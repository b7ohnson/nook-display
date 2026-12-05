import { useState, useEffect, useRef, useMemo } from 'react'
import { doc, collection, onSnapshot, Bytes } from 'firebase/firestore'
import { GALLERY } from 'nook-core/paths'
import { db } from '../firebase'

const GAL_REF = doc(db, ...GALLERY)
// The image bytes, one document per photo, keyed by the same id as the
// photo's entry in GAL_REF. They used to live in Firebase Storage, which
// needs the paid plan. Not in nook-core/paths yet because that is pinned at
// v1 — the companion's useGallery and firestore.rules name the same
// collection, keep them in step.
const PHOTOS_COL = collection(db, 'galleryPhotos')

export function useGallery() {
  const [list, setList]               = useState([])
  const [urls, setUrls]               = useState({}) // photo id -> blob: URL
  const [listLoaded, setListLoaded]   = useState(false)
  const [bytesLoaded, setBytesLoaded] = useState(false)
  const urlMap = useRef(new Map())

  useEffect(() => {
    return onSnapshot(GAL_REF, snap => {
      setList(snap.data()?.photos || [])
      setListLoaded(true)
    }, err => {
      console.error('Gallery snapshot error:', err)
      setList([])
      setListLoaded(true)
    })
  }, [])

  // Bytes become blob: URLs, made once per photo and revoked when it is gone.
  // The slideshow paints photos as CSS backgrounds and keys its load checks by
  // URL, so a short blob: URL beats a data: URL that is megabytes of text.
  useEffect(() => {
    const map = urlMap.current
    const unsub = onSnapshot(PHOTOS_COL, snap => {
      const seen = new Set()
      snap.forEach(d => {
        seen.add(d.id)
        if (map.has(d.id)) return
        const image = d.data().image
        if (!(image instanceof Bytes)) return
        map.set(d.id, URL.createObjectURL(new Blob([image.toUint8Array()], { type: 'image/jpeg' })))
      })
      for (const [id, url] of map) {
        if (!seen.has(id)) { URL.revokeObjectURL(url); map.delete(id) }
      }
      setUrls(Object.fromEntries(map))
      setBytesLoaded(true)
    }, err => {
      console.error('Gallery photos snapshot error:', err)
      setBytesLoaded(true)
    })
    return () => {
      unsub()
      map.forEach(url => URL.revokeObjectURL(url))
      map.clear()
    }
  }, [])

  // Photos uploaded before the move still carry a Storage `url` (they show if
  // Storage still serves them; the slideshow skips them if not). Newer ones
  // get theirs from Firestore. An entry with neither is left out.
  const photos = useMemo(
    () => list.map(p => ({ ...p, url: urls[p.id] || p.url })).filter(p => p.url),
    [list, urls],
  )

  return { photos, loading: !listLoaded || !bytesLoaded }
}
