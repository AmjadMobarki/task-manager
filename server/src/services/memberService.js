import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function getBoardMembers(boardId, userId) {
  // Verify user has access to board
  const board = await prisma.board.findFirst({
    where: {
      id: boardId,
      OR: [
        { userId },
        { members: { some: { userId } } }
      ]
    }
  });

  if (!board) {
    throw new Error('Board not found');
  }

  // Get owner and members
  const boardWithMembers = await prisma.board.findUnique({
    where: { id: boardId },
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
      }
    }
  });

  // Return owner + members
  const members = [
    { ...boardWithMembers.user, role: 'owner' },
    ...boardWithMembers.members.map(m => ({ ...m.user, role: m.role }))
  ];

  return members;
}

export async function addBoardMember(boardId, email, userId) {
  // Verify user is board owner
  const board = await prisma.board.findFirst({
    where: { id: boardId, userId }
  });

  if (!board) {
    throw new Error('Board not found or you are not the owner');
  }

  // Find user by email
  const userToAdd = await prisma.user.findUnique({
    where: { email }
  });

  if (!userToAdd) {
    throw new Error('User not found');
  }

  if (userToAdd.id === userId) {
    throw new Error('You are already the board owner');
  }

  // Check if already a member
  const existingMember = await prisma.boardMember.findUnique({
    where: {
      boardId_userId: { boardId, userId: userToAdd.id }
    }
  });

  if (existingMember) {
    throw new Error('User is already a member');
  }

  // Add member
  const member = await prisma.boardMember.create({
    data: {
      boardId,
      userId: userToAdd.id,
      role: 'member'
    },
    include: {
      user: {
        select: { id: true, name: true, email: true, avatar: true }
      }
    }
  });

  return { ...member.user, role: member.role };
}

export async function removeBoardMember(boardId, memberUserId, userId) {
  // Verify user is board owner
  const board = await prisma.board.findFirst({
    where: { id: boardId, userId }
  });

  if (!board) {
    throw new Error('Board not found or you are not the owner');
  }

  // Remove member
  await prisma.boardMember.delete({
    where: {
      boardId_userId: { boardId, userId: memberUserId }
    }
  });

  // Also remove this user from any task assignments on this board
  const lists = await prisma.list.findMany({
    where: { boardId },
    select: { id: true }
  });

  const listIds = lists.map(l => l.id);

  await prisma.taskAssignee.deleteMany({
    where: {
      userId: memberUserId,
      task: {
        listId: { in: listIds }
      }
    }
  });

  return { success: true };
}

export async function assignTask(taskId, assigneeUserId, userId) {
  // Verify user has access to task's board
  const task = await prisma.task.findFirst({
    where: { id: taskId },
    include: {
      list: {
        include: {
          board: {
            include: { members: true }
          }
        }
      }
    }
  });

  if (!task) {
    throw new Error('Task not found');
  }

  const board = task.list.board;
  const hasAccess = board.userId === userId || board.members.some(m => m.userId === userId);

  if (!hasAccess) {
    throw new Error('Access denied');
  }

  // Verify assignee is a board member or owner
  const isValidAssignee = board.userId === assigneeUserId ||
    board.members.some(m => m.userId === assigneeUserId);

  if (!isValidAssignee) {
    throw new Error('User is not a board member');
  }

  // Check if already assigned
  const existing = await prisma.taskAssignee.findUnique({
    where: {
      taskId_userId: { taskId, userId: assigneeUserId }
    }
  });

  if (existing) {
    throw new Error('User is already assigned');
  }

  // Create assignment
  const assignment = await prisma.taskAssignee.create({
    data: {
      taskId,
      userId: assigneeUserId
    },
    include: {
      user: {
        select: { id: true, name: true, email: true, avatar: true }
      }
    }
  });

  return assignment;
}

export async function unassignTask(taskId, assigneeUserId, userId) {
  // Verify user has access to task's board
  const task = await prisma.task.findFirst({
    where: { id: taskId },
    include: {
      list: {
        include: {
          board: {
            include: { members: true }
          }
        }
      }
    }
  });

  if (!task) {
    throw new Error('Task not found');
  }

  const board = task.list.board;
  const hasAccess = board.userId === userId || board.members.some(m => m.userId === userId);

  if (!hasAccess) {
    throw new Error('Access denied');
  }

  await prisma.taskAssignee.delete({
    where: {
      taskId_userId: { taskId, userId: assigneeUserId }
    }
  });

  return { success: true };
}

export async function getTaskAssignees(taskId, userId) {
  const task = await prisma.task.findFirst({
    where: { id: taskId },
    include: {
      assignees: {
        include: {
          user: {
            select: { id: true, name: true, email: true, avatar: true }
          }
        }
      },
      list: {
        include: {
          board: {
            include: { members: true }
          }
        }
      }
    }
  });

  if (!task) {
    throw new Error('Task not found');
  }

  const board = task.list.board;
  const hasAccess = board.userId === userId || board.members.some(m => m.userId === userId);

  if (!hasAccess) {
    throw new Error('Access denied');
  }

  return task.assignees.map(a => a.user);
}
