import { initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { onDocumentCreated, onDocumentDeleted } from 'firebase-functions/v2/firestore'

initializeApp()
const db = getFirestore()

async function reconcileTreeCount(event) {
    const { uid, treeId } = event.params
    const treeRef = db.doc(`users/${uid}/trees/${treeId}`)
    const markerRef = db.doc(`treeCountMarkers/${uid}/trees/${treeId}`)
    const statsRef = db.doc('publicStats/treeCount')

    await db.runTransaction(async (transaction) => {
        const [tree, marker, stats] = await Promise.all([
            transaction.get(treeRef),
            transaction.get(markerRef),
            transaction.get(statsRef),
        ])
        if (tree.exists === marker.exists) return

        const currentCount = Number(stats.data()?.count || 0)
        const delta = tree.exists ? 1 : -1
        transaction.set(statsRef, {
            count: Math.max(0, currentCount + delta),
            updatedAt: FieldValue.serverTimestamp(),
        }, { merge: true })
        if (tree.exists) {
            transaction.create(markerRef, { countedAt: FieldValue.serverTimestamp() })
        } else {
            transaction.delete(markerRef)
        }
    })
}

export const countTreeCreated = onDocumentCreated(
    'users/{uid}/trees/{treeId}',
    reconcileTreeCount,
)

export const countTreeDeleted = onDocumentDeleted(
    'users/{uid}/trees/{treeId}',
    reconcileTreeCount,
)
