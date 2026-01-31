import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function createList(data, userId) {
  // Verify board belongs to user
  const board = await prisma.board.findFirst({
    where: { id: data.boardId, userId }
  });

  if (!board) {
    throw new Error('Board not found');
  }

  // Get the highest position in the board
  const lastList = await prisma.list.findFirst({
    where: { boardId: data.boardId },
    orderBy: { position: 'desc' }
  });

  const position = lastList ? lastList.position + 1 : 0;

  return prisma.list.create({
    data: {
      name: data.name,
      position,
      boardId: data.boardId
    },
    include: {
      tasks: {
        orderBy: { position: 'asc' },
        include: { subtasks: true }
      }
    }
  });
}

export async function updateList(id, data, userId) {
  // Verify list belongs to user's board
  const list = await prisma.list.findFirst({
    where: { id },
    include: { board: true }
  });

  if (!list || list.board.userId !== userId) {
    throw new Error('List not found');
  }

  const updateData = {};
  if (data.name !== undefined) updateData.name = data.name;

  return prisma.list.update({
    where: { id },
    data: updateData,
    include: {
      tasks: {
        orderBy: { position: 'asc' },
        include: { subtasks: true }
      }
    }
  });
}

export async function deleteList(id, userId) {
  // Verify list belongs to user's board
  const list = await prisma.list.findFirst({
    where: { id },
    include: { board: true }
  });

  if (!list || list.board.userId !== userId) {
    throw new Error('List not found');
  }

  return prisma.list.delete({
    where: { id }
  });
}

export async function reorderLists(boardId, listIds, userId) {
  // Verify board belongs to user
  const board = await prisma.board.findFirst({
    where: { id: boardId, userId }
  });

  if (!board) {
    throw new Error('Board not found');
  }

  // Update positions for all lists
  const updates = listIds.map((listId, index) =>
    prisma.list.update({
      where: { id: listId },
      data: { position: index }
    })
  );

  await prisma.$transaction(updates);

  return prisma.list.findMany({
    where: { boardId },
    orderBy: { position: 'asc' },
    include: {
      tasks: {
        orderBy: { position: 'asc' },
        include: { subtasks: true }
      }
    }
  });
}
