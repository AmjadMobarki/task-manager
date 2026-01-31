import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verifyTaskAccess(taskId, userId) {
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

  return task;
}

export async function getChecklists(taskId, userId) {
  await verifyTaskAccess(taskId, userId);

  return prisma.checklist.findMany({
    where: { taskId },
    include: {
      items: {
        orderBy: { position: 'asc' }
      }
    },
    orderBy: { position: 'asc' }
  });
}

export async function createChecklist(taskId, title, userId) {
  await verifyTaskAccess(taskId, userId);

  // Get highest position
  const lastChecklist = await prisma.checklist.findFirst({
    where: { taskId },
    orderBy: { position: 'desc' }
  });

  const position = lastChecklist ? lastChecklist.position + 1 : 0;

  return prisma.checklist.create({
    data: {
      title,
      position,
      taskId
    },
    include: {
      items: true
    }
  });
}

export async function updateChecklist(checklistId, data, userId) {
  const checklist = await prisma.checklist.findUnique({
    where: { id: checklistId },
    include: { task: true }
  });

  if (!checklist) {
    throw new Error('Checklist not found');
  }

  await verifyTaskAccess(checklist.taskId, userId);

  return prisma.checklist.update({
    where: { id: checklistId },
    data: {
      title: data.title
    },
    include: {
      items: {
        orderBy: { position: 'asc' }
      }
    }
  });
}

export async function deleteChecklist(checklistId, userId) {
  const checklist = await prisma.checklist.findUnique({
    where: { id: checklistId },
    include: { task: true }
  });

  if (!checklist) {
    throw new Error('Checklist not found');
  }

  await verifyTaskAccess(checklist.taskId, userId);

  return prisma.checklist.delete({
    where: { id: checklistId }
  });
}

export async function addChecklistItem(checklistId, title, userId) {
  const checklist = await prisma.checklist.findUnique({
    where: { id: checklistId },
    include: { task: true }
  });

  if (!checklist) {
    throw new Error('Checklist not found');
  }

  await verifyTaskAccess(checklist.taskId, userId);

  // Get highest position
  const lastItem = await prisma.checklistItem.findFirst({
    where: { checklistId },
    orderBy: { position: 'desc' }
  });

  const position = lastItem ? lastItem.position + 1 : 0;

  return prisma.checklistItem.create({
    data: {
      title,
      position,
      checklistId
    }
  });
}

export async function updateChecklistItem(itemId, data, userId) {
  const item = await prisma.checklistItem.findUnique({
    where: { id: itemId },
    include: {
      checklist: {
        include: { task: true }
      }
    }
  });

  if (!item) {
    throw new Error('Checklist item not found');
  }

  await verifyTaskAccess(item.checklist.taskId, userId);

  const updateData = {};
  if (data.title !== undefined) updateData.title = data.title;
  if (data.isCompleted !== undefined) updateData.isCompleted = data.isCompleted;

  return prisma.checklistItem.update({
    where: { id: itemId },
    data: updateData
  });
}

export async function deleteChecklistItem(itemId, userId) {
  const item = await prisma.checklistItem.findUnique({
    where: { id: itemId },
    include: {
      checklist: {
        include: { task: true }
      }
    }
  });

  if (!item) {
    throw new Error('Checklist item not found');
  }

  await verifyTaskAccess(item.checklist.taskId, userId);

  return prisma.checklistItem.delete({
    where: { id: itemId }
  });
}

export async function toggleChecklistItem(itemId, userId) {
  const item = await prisma.checklistItem.findUnique({
    where: { id: itemId },
    include: {
      checklist: {
        include: { task: true }
      }
    }
  });

  if (!item) {
    throw new Error('Checklist item not found');
  }

  await verifyTaskAccess(item.checklist.taskId, userId);

  return prisma.checklistItem.update({
    where: { id: itemId },
    data: { isCompleted: !item.isCompleted }
  });
}
