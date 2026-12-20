import { collection, doc, onSnapshot } from 'firebase/firestore'
import { db } from './firebase'

export function subscribeToTreeCount(onCount, onError) {
    if (!db) return () => { }
    return onSnapshot(doc(db, 'publicStats', 'treeCount'), (snapshot) => {
        onCount(snapshot.exists() ? Number(snapshot.data().count || 0) : null)
    }, onError)
}

export function userTreesCollection(uid) {
    return collection(db, 'users', uid, 'trees')
}
