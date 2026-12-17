import { createContext } from 'react'

// 패널이 다시 그려지거나 닫혔다 열려도 쓰던 글이 남게 하려고 상위 상태에 둔다.
export const replyKey = (commentId) => `reply:${commentId}`
export const putDraft = (drafts, key, text) => ({ ...drafts, [key]: text })
export function dropDraft(drafts, key) {
  if (!(key in drafts)) return drafts
  const { [key]: removed, ...rest } = drafts
  void removed
  return rest
}

// 최신 내용을 받을 때마다 패널이 다시 만들어지므로(MinutesSection의 key) 보관소는 그 바깥에 둔다.
export const DraftContext = createContext({ drafts: {}, setDraft: () => {}, clearDraft: () => {} })
