import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Include for tasks with all related data
const taskInclude = {
  subtasks: true,
  assignees: {
    include: {
      user: {
        select: { id: true, name: true, email: true, avatar: true }
      }
    }
  },
  checklists: {
    orderBy: { position: 'asc' },
    include: {
      items: {
        orderBy: { position: 'asc' }
      }
    }
  }
};

export async function getAllBoards(userId) {
  return prisma.board.findMany({
    where: {
      OR: [
        { userId },
        { members: { some: { userId } } }
      ]
    },
    include: {
      user: {
        select: { id: true, name: true, email: true, avatar: true }
      },
      members: {
        include: {
          user: {
            select: { id: true, name: true, email: true, avatar: true }
          }
        }
      },
      lists: {
        orderBy: { position: 'asc' },
        include: {
          _count: { select: { tasks: true } }
        }
      }
    },
    orderBy: { updatedAt: 'desc' }
  });
}

export async function getBoardById(id, userId) {
  return prisma.board.findFirst({
    where: {
      id,
      OR: [
        { userId },
        { members: { some: { userId } } }
      ]
    },
    include: {
      user: {
        select: { id: true, name: true, email: true, avatar: true }
      },
      members: {
        include: {
          user: {
            select: { id: true, name: true, email: true, avatar: true }
          }
        }
      },
      lists: {
        orderBy: { position: 'asc' },
        include: {
          tasks: {
            where: { parentId: null },
            orderBy: { position: 'asc' },
            include: taskInclude
          }
        }
      }
    }
  });
}

export async function createBoard(data, userId) {
  // Create board with default lists
  return prisma.board.create({
    data: {
      name: data.name,
      description: data.description,
      color: data.color || '#0079bf',
      userId,
      lists: {
        create: [
          { name: 'To Do', position: 0 },
          { name: 'In Progress', position: 1 },
          { name: 'Done', position: 2 }
        ]
      }
    },
    include: {
      user: {
        select: { id: true, name: true, email: true, avatar: true }
      },
      lists: {
        orderBy: { position: 'asc' }
      }
    }
  });
}

export async function updateBoard(id, data, userId) {
  // Verify board belongs to user (only owner can update)
  const board = await prisma.board.findFirst({
    where: { id, userId }
  });

  if (!board) {
    throw new Error('Board not found');
  }

  const updateData = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.color !== undefined) updateData.color = data.color;

  return prisma.board.update({
    where: { id },
    data: updateData,
    include: {
      lists: {
        orderBy: { position: 'asc' }
      }
    }
  });
}

export async function deleteBoard(id, userId) {
  // Verify board belongs to user (only owner can delete)
  const board = await prisma.board.findFirst({
    where: { id, userId }
  });

  if (!board) {
    throw new Error('Board not found');
  }

  return prisma.board.delete({
    where: { id }
  });
}
