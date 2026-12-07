import bcrypt from 'bcryptjs';
import {
  firestoreDb,
  doc,
  setDoc,
  generateId,
  getAllDocs,
  getDocById,
  matchesFilter,
  sortItems,
  wrapDocument,
  FirestoreQuery,
} from './firestoreModel';

const hashIfNeeded = async (password) => {
  if (password && !password.startsWith('$2')) {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
  }
  return password;
};

const attachAuthMethods = (wrapped) => {
  if (!wrapped) return null;
  wrapped.matchPassword = async function (enteredPassword) {
    if (!this.password) return false;
    return await bcrypt.compare(enteredPassword, this.password);
  };
  return wrapped;
};

const beforeUserSave = async (userDoc) => {
  if (userDoc.password && !userDoc.password.startsWith('$2')) {
    userDoc.password = await hashIfNeeded(userDoc.password);
  }
};

class User {
  static async findOne(filter) {
    const users = await getAllDocs('users');
    const user = users.find((u) => matchesFilter(u, filter));
    if (!user) return null;
    return attachAuthMethods(wrapDocument('users', user, beforeUserSave));
  }

  static findById(id) {
    return new FirestoreQuery(async (queryConfig) => {
      const user = await getDocById('users', id);
      if (!user) return null;

      if (queryConfig._selectFields && queryConfig._selectFields.includes('-password')) {
        delete user.password;
      }
      return attachAuthMethods(wrapDocument('users', user, beforeUserSave));
    });
  }

  static find(filter = {}) {
    return new FirestoreQuery(async (queryConfig) => {
      const allUsers = await getAllDocs('users');
      let filtered = allUsers.filter((u) => matchesFilter(u, filter));

      if (queryConfig._sortObj) {
        filtered = sortItems(filtered, queryConfig._sortObj);
      }
      if (queryConfig._limitNum) {
        filtered = filtered.slice(0, queryConfig._limitNum);
      }

      return filtered.map((u) => {
        const clean = { ...u };
        if (queryConfig._selectFields && queryConfig._selectFields.includes('-password')) {
          delete clean.password;
        }
        return wrapDocument('users', clean, beforeUserSave);
      });
    });
  }

  static async countDocuments(filter = {}) {
    const allUsers = await getAllDocs('users');
    return allUsers.filter((u) => matchesFilter(u, filter)).length;
  }

  static async create(data) {
    const id = generateId();
    const hashedPassword = await hashIfNeeded(data.password);
    const now = new Date().toISOString();

    const newUser = {
      _id: id,
      id,
      name: data.name ? data.name.trim() : '',
      email: data.email ? data.email.toLowerCase().trim() : '',
      password: hashedPassword,
      phone: data.phone ? data.phone.trim() : '',
      designation: data.designation ? data.designation.trim() : '',
      role: ['Admin', 'New Client', 'Employee'].includes(data.role) ? data.role : 'Employee',
      isActive: data.isActive !== undefined ? data.isActive : true,
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(doc(firestoreDb, 'users', id), newUser);
    return attachAuthMethods(wrapDocument('users', newUser, beforeUserSave));
  }
}

export default User;
