import { useState, useEffect } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'

const GAL_REF = doc(db, 'skylight', 'gallery')

export function useGallery() {
  const [photos, setPhotos]   = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    return onSnapshot(GAL_REF, snap => {
      setPhotos(snap.data()?.photos || [])
      setError(null)
      setLoading(false)
    }, err => {
      // Most often permission-denied: the display is signed in with an account
      // that is not on the family list in firestore.rules. Keep the reason, so
      // the slideshow can say so instead of claiming the gallery is empty.
      console.error('Gallery snapshot error:', err)
      setPhotos([])
      setError(err?.code || 'unknown')
      setLoading(false)
    })
  }, [])

  return { photos, loading, error }
}
