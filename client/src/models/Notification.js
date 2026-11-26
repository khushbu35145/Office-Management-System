import {
  firestoreDb,
  doc,
  setDoc,
  updateDoc,
  generateId,
  getAllDocs,
  matchesFilter,
  wrapDocument,
  runCollectionFind,
  FirestoreQuery,
} from './firestoreModel';

class Notification {
  static find(filter = {}) {
    return new FirestoreQuery((queryConfig) => runCollectionFind('notifications', filter, queryConfig));
  }

  static async findOne(filter = {}) {
    const allNotifs = await getAllDocs('notifications');
    const item = allNotifs.find((n) => matchesFilter(n, filter));
    return item ? wrapDocument('notifications', item) : null;
  }

  static async countDocuments(filter = {}) {
    const allNotifs = await getAllDocs('notifications');
    return allNotifs.filter((n) => matchesFilter(n, filter)).length;
  }

  static async findOneAndUpdate(filter, updateData) {
    const allNotifs = await getAllDocs('notifications');
    const item = allNotifs.find((n) => matchesFilter(n, filter));
    if (!item) return null;

    const updated = { ...item, ...updateData };
    await updateDoc(doc(firestoreDb, 'notifications', item._id), updateData);
    return wrapDocument('notifications', updated);
  }

  static async updateMany(filter, updateData) {
    const allNotifs = await getAllDocs('notifications');
    const matching = allNotifs.filter((n) => matchesFilter(n, filter));

    await Promise.all(
      matching.map((item) => updateDoc(doc(firestoreDb, 'notifications', item._id), updateData))
    );

    return { modifiedCount: matching.length };
  }

  static async insertMany(items = []) {
    return Promise.all(items.map((item) => Notification.create(item)));
  }

  static async create(data) {
    if (Array.isArray(data)) {
      return await Notification.insertMany(data);
    }

    const id = generateId();
    const now = new Date().toISOString();

    const newNotif = {
      _id: id,
      id,
      userId: data.userId ? (data.userId._id || data.userId).toString() : null,
      message: data.message || '',
      type: data.type || 'GENERAL',
      relatedProject: data.relatedProject ? (data.relatedProject._id || data.relatedProject).toString() : null,
      relatedTask: data.relatedTask ? (data.relatedTask._id || data.relatedTask).toString() : null,
      isRead: data.isRead !== undefined ? data.isRead : false,
      createdAt: data.createdAt ? new Date(data.createdAt).toISOString() : now,
    };

    await setDoc(doc(firestoreDb, 'notifications', id), newNotif);
    return wrapDocument('notifications', newNotif);
  }
}

export default Notification;
