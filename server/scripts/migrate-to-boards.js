/**
 * Migration script to convert existing tasks to the new board structure.
 *
 * This script:
 * 1. Creates a default board for each existing user
 * 2. Creates 3 default lists (To Do, In Progress, Done)
 * 3. Moves existing tasks to appropriate lists based on their current status
 * 4. Assigns position values based on createdAt order
 *
 * Usage: node scripts/migrate-to-boards.js
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Map old status values to list names
const STATUS_TO_LIST = {
  'TODO': 'To Do',
  'IN_PROGRESS': 'In Progress',
  'COMPLETED': 'Done'
};

async function migrateToBoards() {
  console.log('Starting migration to board structure...\n');

  try {
    // Get all users
    const users = await prisma.user.findMany();
    console.log(`Found ${users.length} users to migrate\n`);

    for (const user of users) {
      console.log(`Migrating user: ${user.email}`);

      // Check if user already has boards (skip if already migrated)
      const existingBoards = await prisma.board.findMany({
        where: { userId: user.id }
      });

      if (existingBoards.length > 0) {
        console.log(`  - User already has ${existingBoards.length} board(s), skipping...\n`);
        continue;
      }

      // Create default board
      const board = await prisma.board.create({
        data: {
          name: 'My Tasks',
          description: 'Migrated from previous task structure',
          color: '#0079bf',
          userId: user.id
        }
      });
      console.log(`  - Created board: ${board.name}`);

      // Create default lists
      const lists = {};
      const listNames = ['To Do', 'In Progress', 'Done'];

      for (let i = 0; i < listNames.length; i++) {
        const list = await prisma.list.create({
          data: {
            name: listNames[i],
            position: i,
            boardId: board.id
          }
        });
        lists[listNames[i]] = list;
        console.log(`  - Created list: ${list.name}`);
      }

      // Get all tasks for this user (only parent tasks, subtasks will be handled separately)
      // Note: This uses the old schema with status field
      // We need to use raw SQL since the schema has changed
      const tasks = await prisma.$queryRaw`
        SELECT id, title, description, priority, status, category, "dueDate", "parentId", "userId", "createdAt", "updatedAt"
        FROM "Task"
        WHERE "userId" = ${user.id}
        ORDER BY "createdAt" ASC
      `;

      console.log(`  - Found ${tasks.length} tasks to migrate`);

      // Group tasks by status and track positions
      const positionsByList = {
        'To Do': 0,
        'In Progress': 0,
        'Done': 0
      };

      for (const task of tasks) {
        const listName = STATUS_TO_LIST[task.status] || 'To Do';
        const targetList = lists[listName];
        const position = positionsByList[listName]++;

        // Update task with new listId and position
        await prisma.$executeRaw`
          UPDATE "Task"
          SET "listId" = ${targetList.id}, position = ${position}
          WHERE id = ${task.id}
        `;
      }

      console.log(`  - Migrated tasks to lists\n`);
    }

    console.log('Migration completed successfully!');
    console.log('\nNext steps:');
    console.log('1. Run "npx prisma db push" if you haven\'t already');
    console.log('2. Restart your server');
    console.log('3. Test the application');

  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the migration
migrateToBoards()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
