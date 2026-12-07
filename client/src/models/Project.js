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

class Project {
  static findById(id) {
    return new FirestoreQuery(async (queryConfig) => {
      let projectData = await getDocById('projects', id);
      if (!projectData) return null;

      if (queryConfig._populates.length > 0) {
        const [populated] = await populateItems([projectData], queryConfig._populates);
        projectData = populated;
      }
      return wrapDocument('projects', projectData);
    });
  }

  static find(filter = {}) {
    return new FirestoreQuery((queryConfig) => runCollectionFind('projects', filter, queryConfig));
  }

  static async countDocuments(filter = {}) {
    const allProjects = await getAllDocs('projects');
    return allProjects.filter((p) => matchesFilter(p, filter)).length;
  }

  static async create(data) {
    const id = generateId();
    const now = new Date().toISOString();

    const newProject = {
      _id: id,
      id,
      projectName: data.projectName ? data.projectName.trim() : '',
      startDate: data.startDate ? new Date(data.startDate).toISOString() : now,
      endDate: data.endDate ? new Date(data.endDate).toISOString() : null,
      projectOwner: data.projectOwner ? (data.projectOwner._id || data.projectOwner).toString() : null,
      projectClient: data.projectClient ? (data.projectClient._id || data.projectClient).toString() : null,
      members: Array.isArray(data.members) ? data.members.map((m) => (m._id || m).toString()) : [],
      deadlineExtensionCount: data.deadlineExtensionCount || 0,
      deadlineHistory: Array.isArray(data.deadlineHistory) ? data.deadlineHistory : [],
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(doc(firestoreDb, 'projects', id), newProject);
    return wrapDocument('projects', newProject);
  }
}

export default Project;
