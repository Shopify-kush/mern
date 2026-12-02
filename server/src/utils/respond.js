// One response shape for the whole API:
//   success → { data: ... }
//   failure → { error: { message, code } }
export const ok = (res, data, status = 200) => res.status(status).json({ data })

export const fail = (res, status, message, code) => res.status(status).json({ error: { message, code } })
