import {
  firestoreDb,
  doc,
  setDoc,
  generateId,
  getAllDocs,
  matchesFilter,
  sortItems,
  populateItems,
  wrapDocument,
  runCollectionFind,
  FirestoreQuery,
} from './firestoreModel';

class TaskHistory {
  static find(filter = {}) {
    return new FirestoreQuery((queryConfig) => runCollectionFind('task_history', filter, queryConfig));
  }

  static findOne(filter = {}) {
    return new FirestoreQuery(async (queryConfig) => {
      const allHistory = await getAllDocs('task_history');
      let filtered = allHistory.filter((h) => matchesFilter(h, filter));

      if (queryConfig._sortObj) {
        filtered = sortItems(filtered, queryConfig._sortObj);
      }
      if (filtered.length === 0) return null;

      let item = filtered[0];
      if (queryConfig._populates.length > 0) {
        const [populated] = await populateItems([item], queryConfig._populates);
        item = populated;
      }

      return wrapDocument('task_history', item);
    });
  }

  static async create(data) {
    const id = generateId();
    const now = new Date().toISOString();

    const newHistory = {
      _id: id,
      id,
      taskId: data.taskId ? (data.taskId._id || data.taskId).toString() : null,
      action: data.action || 'Updated',
      changedBy: data.changedBy ? (data.changedBy._id || data.changedBy).toString() : null,
      date: data.date ? new Date(data.date).toISOString() : now,
      details: data.details || '',
      createdAt: now,
    };

    await setDoc(doc(firestoreDb, 'task_history', id), newHistory);
    return wrapDocument('task_history', newHistory);
  }
}

export default TaskHistory;
