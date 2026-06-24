import api from './api'

export interface UploadResult {
  url: string
  filename: string
  original_name: string
  size: number
}

const uploadApi = {
  uploadImage: async (file: File | Blob): Promise<UploadResult> => {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post('/upload/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },
}

export default uploadApi
