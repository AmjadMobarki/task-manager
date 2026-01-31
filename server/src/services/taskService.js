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

// Helper to check board access
async function verifyBoardAccess(boardId, userId) {
  const board = await prisma.board.findFirst({
    where: {
      id: boardId,
      OR: [
        { userId },
        { members: { some: { userId } } }
      ]
    }
  });
  return !!board;
}

export async function getTasksByList(listId, userId) {
  const list = await prisma.list.findFirst({
    where: { id: listId },
    include: { board: { include: { members: true } } }
  });

  if (!list) {
    throw new Error('List not found');
  }

  const hasAccess = list.board.userId === userId ||
    list.board.members.some(m => m.userId === userId);

  if (!hasAccess) {
    throw new Error('Access denied');
  }

  return prisma.task.findMany({
    where: { listId, parentId: null },
    include: taskInclude,
    orderBy: { position: 'asc' }
  });
}

export async function getTaskById(id, userId) {
  const task = await prisma.task.findFirst({
    where: { id },
    include: {
      ...taskInclude,
      list: {
        include: {
          board: { include: { members: true } }
        }
      }
    }
  });

  if (!task) return null;

  const hasAccess = task.list.board.userId === userId ||
    task.list.board.members.some(m => m.userId === userId);

  if (!hasAccess) return null;

  return task;
}

export async function createTask(data, userId) {
  const list = await prisma.list.findFirst({
    where: { id: data.listId },
    include: { board: { include: { members: true } } }
  });

  if (!list) {
    throw new Error('List not found');
  }

  const hasAccess = list.board.userId === userId ||
    list.board.members.some(m => m.userId === userId);

  if (!hasAccess) {
    throw new Error('Access denied');
  }

  // Get the highest position in the list
  const lastTask = await prisma.task.findFirst({
    where: { listId: data.listId, parentId: null },
    orderBy: { position: 'desc' }
  });

  const position = lastTask ? lastTask.position + 1 : 0;

  return prisma.task.create({
    data: {
      title: data.title,
      description: data.description,
      priority: data.priority || 'MEDIUM',
      position,
      category: data.category,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      startDate: data.startDate ? new Date(data.startDate) : null,
      parentId: data.parentId,
      listId: data.listId
    },
    include: taskInclude
  });
}

export async function updateTask(id, data, userId) {
  const task = await prisma.task.findFirst({
    where: { id },
    include: {
      list: { include: { board: { include: { members: true } } } }
    }
  });

  if (!task) {
    throw new Error('Task not found');
  }

  const hasAccess = task.list.board.userId === userId ||
    task.list.board.members.some(m => m.userId === userId);

  if (!hasAccess) {
    throw new Error('Access denied');
  }

  const updateData = {};

  if (data.title !== undefined) updateData.title = data.title;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.priority !== undefined) updateData.priority = data.priority;
  if (data.category !== undefined) updateData.category = data.category;
  if (data.dueDate !== undefined) {
    updateData.dueDate = data.dueDate ? new Date(data.dueDate) : null;
  }
  if (data.startDate !== undefined) {
    updateData.startDate = data.startDate ? new Date(data.startDate) : null;
  }
  if (data.parentId !== undefined) updateData.parentId = data.parentId;

  return prisma.task.update({
    where: { id },
    data: updateData,
    include: taskInclude
  });
}

export async function deleteTask(id, userId) {
  const task = await prisma.task.findFirst({
    where: { id },
    include: {
      list: { include: { board: { include: { members: true } } } }
    }
  });

  if (!task) {
    throw new Error('Task not found');
  }

  const hasAccess = task.list.board.userId === userId ||
    task.list.board.members.some(m => m.userId === userId);

  if (!hasAccess) {
    throw new Error('Access denied');
  }

  return prisma.task.delete({
    where: { id }
  });
}

export async function moveTask(id, targetListId, position, userId) {
  const task = await prisma.task.findFirst({
    where: { id },
    include: {
      list: { include: { board: { include: { members: true } } } }
    }
  });

  if (!task) {
    throw new Error('Task not found');
  }

  const hasAccess = task.list.board.userId === userId ||
    task.list.board.members.some(m => m.userId === userId);

  if (!hasAccess) {
    throw new Error('Access denied');
  }

  const targetList = await prisma.list.findFirst({
    where: { id: targetListId },
    include: { board: { include: { members: true } } }
  });

  if (!targetList) {
    throw new Error('Target list not found');
  }

  const targetHasAccess = targetList.board.userId === userId ||
    targetList.board.members.some(m => m.userId === userId);

  if (!targetHasAccess) {
    throw new Error('Access denied');
  }

  const sourceListId = task.listId;
  const isMovingBetweenLists = sourceListId !== targetListId;

  return prisma.$transaction(async (tx) => {
    if (isMovingBetweenLists) {
      await tx.task.updateMany({
        where: {
          listId: sourceListId,
          parentId: null,
          position: { gt: task.position }
        },
        data: { position: { decrement: 1 } }
      });

      await tx.task.updateMany({
        where: {
          listId: targetListId,
          parentId: null,
          position: { gte: position }
        },
        data: { position: { increment: 1 } }
      });
    } else {
      if (task.position < position) {
        await tx.task.updateMany({
          where: {
            listId: sourceListId,
            parentId: null,
            position: { gt: task.position, lte: position }
          },
          data: { position: { decrement: 1 } }
        });
      } else if (task.position > position) {
        await tx.task.updateMany({
          where: {
            listId: sourceListId,
            parentId: null,
            position: { gte: position, lt: task.position }
          },
          data: { position: { increment: 1 } }
        });
      }
    }

    return tx.task.update({
      where: { id },
      data: {
        listId: targetListId,
        position
      },
      include: taskInclude
    });
  });
}

export async function reorderTasks(listId, taskIds, userId) {
  const list = await prisma.list.findFirst({
    where: { id: listId },
    include: { board: { include: { members: true } } }
  });

  if (!list) {
    throw new Error('List not found');
  }

  const hasAccess = list.board.userId === userId ||
    list.board.members.some(m => m.userId === userId);

  if (!hasAccess) {
    throw new Error('Access denied');
  }

  const updates = taskIds.map((taskId, index) =>
    prisma.task.update({
      where: { id: taskId },
      data: { position: index }
    })
  );

  await prisma.$transaction(updates);

  return prisma.task.findMany({
    where: { listId, parentId: null },
    orderBy: { position: 'asc' },
    include: taskInclude
  });
}

export async function getCategories(userId) {
  const tasks = await prisma.task.findMany({
    where: {
      category: { not: null },
      list: {
        board: {
          OR: [
            { userId },
            { members: { some: { userId } } }
          ]
        }
      }
    },
    select: { category: true },
    distinct: ['category']
  });
  return tasks.map(t => t.category).filter(Boolean);
}

export async function getTasksForContext(userId) {
  const boards = await prisma.board.findMany({
    where: {
      OR: [
        { userId },
        { members: { some: { userId } } }
      ]
    },
    include: {
      lists: {
        orderBy: { position: 'asc' },
        include: {
          tasks: {
            where: { parentId: null },
            select: {
              title: true,
              priority: true,
              category: true,
              dueDate: true
            }
          }
        }
      }
    }
  });

  const tasks = [];
  for (const board of boards) {
    const listsWithoutLast = board.lists.slice(0, -1);
    for (const list of listsWithoutLast) {
      tasks.push(...list.tasks.map(t => ({
        ...t,
        listName: list.name
      })));
    }
  }

  return tasks;
}
