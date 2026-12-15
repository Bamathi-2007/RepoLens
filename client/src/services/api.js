import axios from 'axios'

const client = axios.create({
  baseURL: '/api',
  timeout: 20000,
  headers: { Accept: 'application/json' },
})

async function requestData(request) {
  const response = await request
  return response.data
}

export function getApiErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    if (error.response?.data?.error?.message) {
      return error.response.data.error.message
    }
    if (error.code === 'ECONNABORTED') {
      return 'The request took too long. Please try again.'
    }
    if (!error.response) {
      return 'The RepoLens API could not be reached. Check that the server is running.'
    }
  }

  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}

export function listRepos({ page = 1, limit = 20 } = {}) {
  return requestData(client.get('/repos', { params: { page, limit } }))
}

export function importRepo(githubUrl) {
  return requestData(client.post('/repos/import', { githubUrl }))
}

export function deleteRepo(repoId) {
  return requestData(client.delete(`/repos/${encodeURIComponent(repoId)}`))
}

export function getRepo(id) {
  return requestData(client.get(`/repos/${encodeURIComponent(id)}`))
}

export function listNotes(repoId) {
  return requestData(client.get(`/repos/${encodeURIComponent(repoId)}/notes`))
}

export function createNote(repoId, note) {
  return requestData(client.post(`/repos/${encodeURIComponent(repoId)}/notes`, note))
}

export function deleteNote(noteId) {
  return requestData(client.delete(`/notes/${encodeURIComponent(noteId)}`))
}
