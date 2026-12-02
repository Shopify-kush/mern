// Small helper for calling our Express API.
// The API answers { data } on success and { error: { message, code } } on failure.
// Returns data, or throws an Error with the server's message so pages can show it.
export async function api(path, { body, ...options } = {}) {
  const isForm = body instanceof FormData // file uploads: the browser sets the multipart header itself
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: isForm ? undefined : { 'Content-Type': 'application/json' },
    body: isForm ? body : body && JSON.stringify(body),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.error?.message || 'Something went wrong')
  return json.data
}
