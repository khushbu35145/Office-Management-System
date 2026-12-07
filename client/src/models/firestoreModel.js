import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { firestoreDb } from '../config/firebase';

/**
 * Generates a 24-character hex document ID compatible with existing Firestore IDs.
 */
export const generateId = () => {
  const bytes = new Uint8Array(12);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

/**
 * Recursively converts Firestore Timestamp and Date values to ISO strings.
 */
export const normalizeDates = (value) => {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object' && typeof value.toDate === 'function') {
    return value.toDate().toISOString();
  }
  if (Array.isArray(value)) {
    return value.map(normalizeDates);
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = normalizeDates(v);
    }
    return out;
  }
  return value;
};

/**
 * Converts a Firestore DocumentSnapshot to a plain JS object with `_id` and `id`.
 */
export const docToData = (docSnap) => {
  if (!docSnap || !docSnap.exists || !docSnap.exists()) return null;
  const data = normalizeDates(docSnap.data());
  return {
    ...data,
    _id: docSnap.id,
    id: docSnap.id,
  };
};

/**
 * Evaluates a MongoDB-style filter object against an in-memory document.
 */
export const matchesFilter = (item, filter) => {
  if (!filter || Object.keys(filter).length === 0) return true;

  for (const [key, val] of Object.entries(filter)) {
    if (key === '$or') {
      if (!Array.isArray(val)) continue;
      if (!val.some((subFilter) => matchesFilter(item, subFilter))) return false;
      continue;
    }

    const itemVal = item[key];

    if (val && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
      if ('$ne' in val) {
        if (itemVal === val.$ne) return false;
        if (val.$ne === null && (itemVal === null || itemVal === undefined)) return false;
      }
      if ('$in' in val) {
        if (!Array.isArray(val.$in)) return false;
        const stringVal = itemVal ? itemVal.toString() : '';
        const inMatch = val.$in.some((target) => (target ? target.toString() === stringVal : false));
        if (!inMatch) return false;
      }
      if ('$lt' in val) {
        const itemDate = itemVal ? new Date(itemVal).getTime() : 0;
        const targetDate = new Date(val.$lt).getTime();
        if (!itemVal || itemDate >= targetDate) return false;
      }
      if ('$lte' in val) {
        const itemDate = itemVal ? new Date(itemVal).getTime() : 0;
        const targetDate = new Date(val.$lte).getTime();
        if (!itemVal || itemDate > targetDate) return false;
      }
      if ('$gt' in val) {
        const itemDate = itemVal ? new Date(itemVal).getTime() : 0;
        const targetDate = new Date(val.$gt).getTime();
        if (!itemVal || itemDate <= targetDate) return false;
      }
      if ('$gte' in val) {
        const itemDate = itemVal ? new Date(itemVal).getTime() : 0;
        const targetDate = new Date(val.$gte).getTime();
        if (!itemVal || itemDate < targetDate) return false;
      }
      continue;
    }

    if (val === null || val === undefined) {
      if (itemVal !== null && itemVal !== undefined) return false;
    } else if (Array.isArray(itemVal)) {
      const targetStr = val.toString();
      const hasItem = itemVal.some((v) => (v ? v.toString() === targetStr : false));
      if (!hasItem) return false;
    } else {
      const vStr = val instanceof Date ? val.toISOString() : val.toString();
      const itemStr =
        itemVal instanceof Date
          ? itemVal.toISOString()
          : itemVal !== undefined && itemVal !== null
            ? itemVal.toString()
            : '';
      if (itemStr !== vStr) return false;
    }
  }

  return true;
};

/**
 * Sorts an array of documents using a `{ field: 1 | -1 }` specification.
 */
export const sortItems = (items, sortObj) => {
  if (!sortObj) return items;
  const entries = Object.entries(sortObj);
  if (entries.length === 0) return items;

  return [...items].sort((a, b) => {
    for (const [key, order] of entries) {
      let valA = a[key];
      let valB = b[key];

      const isDateKey = key.includes('Date') || key.includes('At') || key === 'date';
      if (valA instanceof Date) valA = valA.getTime();
      else if (typeof valA === 'string' && isDateKey && !isNaN(Date.parse(valA))) {
        valA = new Date(valA).getTime();
      }

      if (valB instanceof Date) valB = valB.getTime();
      else if (typeof valB === 'string' && isDateKey && !isNaN(Date.parse(valB))) {
        valB = new Date(valB).getTime();
      }

      if (valA < valB) return order === -1 ? 1 : -1;
      if (valA > valB) return order === -1 ? -1 : 1;
    }
    return 0;
  });
};

/**
 * Fetches all documents in a Firestore collection.
 */
export const getAllDocs = async (collectionName) => {
  const snapshot = await getDocs(collection(firestoreDb, collectionName));
  const list = [];
  snapshot.forEach((d) => {
    list.push(docToData(d));
  });
  return list;
};

/**
 * Fetches a single document by ID from a Firestore collection.
 */
export const getDocById = async (collectionName, id) => {
  if (!id) return null;
  const sId = (id._id || id).toString();
  const docSnap = await getDoc(doc(firestoreDb, collectionName, sId));
  return docSnap.exists() ? docToData(docSnap) : null;
};

/**
 * Chainable thenable query builder supporting populate, sort, limit, and select.
 */
export class FirestoreQuery {
  constructor(executor) {
    this._executor = executor;
    this._populates = [];
    this._sortObj = null;
    this._limitNum = null;
    this._selectFields = null;
  }

  populate(fieldOrConfig, select) {
    if (typeof fieldOrConfig === 'string') {
      fieldOrConfig
        .trim()
        .split(/\s+/)
        .forEach((f) => {
          this._populates.push({ path: f, select });
        });
    } else if (typeof fieldOrConfig === 'object' && fieldOrConfig.path) {
      this._populates.push(fieldOrConfig);
    }
    return this;
  }

  sort(sortObj) {
    this._sortObj = sortObj;
    return this;
  }

  limit(num) {
    this._limitNum = num;
    return this;
  }

  select(selectFields) {
    this._selectFields = selectFields;
    return this;
  }

  async exec() {
    return await this._executor(this);
  }

  then(onFulfilled, onRejected) {
    return this.exec().then(onFulfilled, onRejected);
  }

  catch(onRejected) {
    return this.exec().catch(onRejected);
  }
}

const USER_REF_PATHS = new Set([
  'projectOwner',
  'projectClient',
  'createdBy',
  'finishedBy',
  'completedBy',
  'rejectedBy',
  'changedBy',
  'members',
  'deadlineHistory.extendedBy',
]);

const PROJECT_REF_PATHS = new Set(['projectId', 'relatedProject']);
const TASK_REF_PATHS = new Set(['relatedTask', 'taskId']);

const collectNeededCollections = (populates, needed = new Set()) => {
  for (const pop of populates) {
    if (USER_REF_PATHS.has(pop.path)) needed.add('users');
    if (PROJECT_REF_PATHS.has(pop.path)) needed.add('projects');
    if (TASK_REF_PATHS.has(pop.path)) needed.add('tasks');
    if (pop.populate) {
      const nested = Array.isArray(pop.populate) ? pop.populate : [pop.populate];
      collectNeededCollections(nested, needed);
    }
  }
  return needed;
};

const sanitizeUser = (u) => {
  if (!u) return null;
  const clean = { ...u };
  delete clean.password;
  return clean;
};

/**
 * Populates referenced documents on query result items.
 */
export const populateItems = async (items, populates) => {
  if (!items || items.length === 0 || !populates || populates.length === 0) return items;

  const needed = collectNeededCollections(populates);
  const [users, projects, tasks] = await Promise.all([
    needed.has('users') ? getAllDocs('users') : Promise.resolve([]),
    needed.has('projects') ? getAllDocs('projects') : Promise.resolve([]),
    needed.has('tasks') ? getAllDocs('tasks') : Promise.resolve([]),
  ]);

  const userMap = new Map(users.map((u) => [u._id, u]));
  const projectMap = new Map(projects.map((p) => [p._id, p]));
  const taskMap = new Map(tasks.map((t) => [t._id, t]));

  const populateSingle = (obj, popConfig) => {
    if (!obj) return obj;
    const path = popConfig.path;

    if (
      path === 'projectOwner' ||
      path === 'projectClient' ||
      path === 'createdBy' ||
      path === 'finishedBy' ||
      path === 'completedBy' ||
      path === 'rejectedBy' ||
      path === 'changedBy'
    ) {
      const uId = obj[path] ? (obj[path]._id || obj[path]).toString() : null;
      if (uId && userMap.has(uId)) {
        obj[path] = sanitizeUser(userMap.get(uId));
      }
    } else if (path === 'members') {
      if (Array.isArray(obj.members)) {
        obj.members = obj.members.map((mId) => {
          const sId = mId ? (mId._id || mId).toString() : null;
          return sId && userMap.has(sId) ? sanitizeUser(userMap.get(sId)) : mId;
        });
      }
    } else if (path === 'projectId' || path === 'relatedProject') {
      const pId = obj[path] ? (obj[path]._id || obj[path]).toString() : null;
      if (pId && projectMap.has(pId)) {
        const pObj = { ...projectMap.get(pId) };
        if (popConfig.populate) {
          const nested = Array.isArray(popConfig.populate) ? popConfig.populate : [popConfig.populate];
          nested.forEach((nPop) => populateSingle(pObj, nPop));
        }
        obj[path] = pObj;
      }
    } else if (path === 'relatedTask' || path === 'taskId') {
      const tId = obj[path] ? (obj[path]._id || obj[path]).toString() : null;
      if (tId && taskMap.has(tId)) {
        const tObj = { ...taskMap.get(tId) };
        if (popConfig.populate) {
          const nested = Array.isArray(popConfig.populate) ? popConfig.populate : [popConfig.populate];
          nested.forEach((nPop) => populateSingle(tObj, nPop));
        }
        obj[path] = tObj;
      }
    } else if (path === 'deadlineHistory.extendedBy') {
      if (Array.isArray(obj.deadlineHistory)) {
        obj.deadlineHistory.forEach((dh) => {
          const uId = dh.extendedBy ? (dh.extendedBy._id || dh.extendedBy).toString() : null;
          if (uId && userMap.has(uId)) {
            dh.extendedBy = sanitizeUser(userMap.get(uId));
          }
        });
      }
    }
    return obj;
  };

  for (const item of items) {
    for (const pop of populates) {
      populateSingle(item, pop);
    }
  }

  return items;
};

/**
 * Wraps a plain object as a Firestore document instance with `.save()` and `.toObject()`.
 */
export const wrapDocument = (collectionName, data, onBeforeSave = null) => {
  if (!data) return null;

  class DocumentInstance {
    constructor(initialData) {
      Object.assign(this, initialData);
      this._collectionName = collectionName;
      if (!this._id) {
        this._id = generateId();
        this.id = this._id;
      }
    }

    toObject() {
      const clone = { ...this };
      delete clone._collectionName;
      return clone;
    }

    async save() {
      const id = this._id || this.id;
      if (onBeforeSave) {
        await onBeforeSave(this);
      }
      const dataToSave = normalizeDates({ ...this });
      delete dataToSave._collectionName;
      dataToSave.updatedAt = new Date().toISOString();

      await setDoc(doc(firestoreDb, this._collectionName, id), dataToSave, { merge: true });
      Object.assign(this, dataToSave);
      return this;
    }
  }

  return new DocumentInstance(data);
};

/**
 * Executes a standard collection find query using filter, sort, limit, and populate.
 */
export const runCollectionFind = async (collectionName, filter, queryConfig) => {
  const allDocs = await getAllDocs(collectionName);
  let filtered = allDocs.filter((item) => matchesFilter(item, filter));

  if (queryConfig._sortObj) {
    filtered = sortItems(filtered, queryConfig._sortObj);
  }
  if (queryConfig._limitNum) {
    filtered = filtered.slice(0, queryConfig._limitNum);
  }
  if (queryConfig._populates.length > 0) {
    filtered = await populateItems(filtered, queryConfig._populates);
  }

  return filtered.map((item) => wrapDocument(collectionName, item));
};

export { firestoreDb, doc, setDoc, updateDoc };
