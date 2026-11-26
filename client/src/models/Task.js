import {
  firestoreDb,
  doc,
  setDoc,
  generateId,
  getAllDocs,
  getDocById,
  matchesFilter,
  populateItems,
  wrapDocument,
  runCollectionFind,
  FirestoreQuery,
} from './firestoreModel';

class Task {
  static findById(id) {
    return new FirestoreQuery(async (queryConfig) => {
      let taskData = await getDocById('tasks', id);
      if (!taskData) return null;

      if (queryConfig._populates.length > 0) {
        const [populated] = await populateItems([taskData], queryConfig._populates);
        taskData = populated;
      }
      return wrapDocument('tasks', taskData);
    });
  }

  static find(filter = {}) {
    return new FirestoreQuery((queryConfig) => runCollectionFind('tasks', filter, queryConfig));
  }

  static async countDocuments(filter = {}) {
    const allTasks = await getAllDocs('tasks');
    return allTasks.filter((t) => matchesFilter(t, filter)).length;
  }

  static async create(data) {
    const id = generateId();
    const now = new Date().toISOString();

    const newTask = {
      _id: id,
      id,
      projectId: data.projectId ? (data.projectId._id || data.projectId).toString() : null,
      taskCode: data.taskCode || 'TSK-' + Math.floor(100000 + Math.random() * 900000),
      taskName: data.taskName ? data.taskName.trim() : '',
      status: data.status || 'New',
      createdBy: data.createdBy ? (data.createdBy._id || data.createdBy).toString() : null,
      plannedStartDate: data.plannedStartDate ? new Date(data.plannedStartDate).toISOString() : null,
      deadline: data.deadline ? new Date(data.deadline).toISOString() : null,
      actualStartDate: data.actualStartDate ? new Date(data.actualStartDate).toISOString() : null,
      finishedAt: data.finishedAt ? new Date(data.finishedAt).toISOString() : null,
      finishedBy: data.finishedBy ? (data.finishedBy._id || data.finishedBy).toString() : null,
      completedAt: data.completedAt ? new Date(data.completedAt).toISOString() : null,
      completedBy: data.completedBy ? (data.completedBy._id || data.completedBy).toString() : null,
      rejectedAt: data.rejectedAt ? new Date(data.rejectedAt).toISOString() : null,
      rejectedBy: data.rejectedBy ? (data.rejectedBy._id || data.rejectedBy).toString() : null,
      rejectionReason: data.rejectionReason || null,
      createdAt: data.createdAt ? new Date(data.createdAt).toISOString() : now,
      updatedAt: now,
    };

    await setDoc(doc(firestoreDb, 'tasks', id), newTask);
    return wrapDocument('tasks', newTask);
  }
}

export default Task;
