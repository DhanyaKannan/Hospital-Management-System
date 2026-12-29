export async function api(path, body, method = body ? 'POST' : 'GET') {
  const res = await fetch('/api/' + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sessionStorage.token },
    body: body && JSON.stringify(body),
  });
  const data = await res.json();
  if (res.status === 401) { sessionStorage.clear(); location.reload(); }
  if (!res.ok) throw new Error(data.message);
  return data;
}
