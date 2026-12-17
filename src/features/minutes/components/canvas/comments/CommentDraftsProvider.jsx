import { useMemo, useState } from 'react'
import { DraftContext, dropDraft, putDraft } from './commentDrafts.js'

export default function CommentDraftsProvider({ children }) {
  const [drafts, setDrafts] = useState({})
  const value = useMemo(() => ({
    drafts,
    setDraft: (key, text) => setDrafts((previous) => putDraft(previous, key, text)),
    clearDraft: (key) => setDrafts((previous) => dropDraft(previous, key)),
  }), [drafts])
  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>
}
