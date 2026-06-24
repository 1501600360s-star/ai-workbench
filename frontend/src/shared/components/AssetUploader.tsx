import { useState, useRef, useCallback } from 'react'
import { Upload, Check, AlertCircle, Image, Film, Music, File } from 'lucide-react'
import { useAssetStore } from '../store/assetStore'

interface AssetUploaderProps {
  folderId?: string
}

export default function AssetUploader({ folderId }: AssetUploaderProps) {
  const { uploadAssets, uploadingFiles } = useAssetStore()
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return

      const fileArray = Array.from(files)
      await uploadAssets(fileArray, folderId)
    },
    [uploadAssets, folderId]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      handleFiles(e.dataTransfer.files)
    },
    [handleFiles]
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'image':
        return <Image size={16} />
      case 'video':
        return <Film size={16} />
      case 'audio':
        return <Music size={16} />
      default:
        return <File size={16} />
    }
  }

  return (
    <div className="space-y-2">
      <div
        className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all ${
          isDragging
            ? 'border-primary bg-primary/10'
            : 'border-border hover:border-primary/50 hover:bg-muted/30'
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={handleClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*,audio/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <Upload size={24} className="mx-auto mb-2 text-muted-foreground" />
        <p className="text-sm font-medium">拖拽文件到此处或点击上传</p>
        <p className="text-xs text-muted-foreground mt-1">
          支持图片、视频、音频文件
        </p>
      </div>

      {uploadingFiles.length > 0 && (
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {uploadingFiles.map((uploadingFile) => (
            <div
              key={uploadingFile.id}
              className="flex items-center gap-2 p-2 bg-muted/30 rounded-md"
            >
              <div className="text-muted-foreground">
                {getFileIcon(uploadingFile.asset?.type || 'other')}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm truncate">{uploadingFile.file.name}</p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        uploadingFile.status === 'error'
                          ? 'bg-destructive'
                          : uploadingFile.status === 'success'
                          ? 'bg-green-500'
                          : 'bg-primary'
                      }`}
                      style={{ width: `${uploadingFile.progress}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground w-10 text-right">
                    {uploadingFile.progress}%
                  </span>
                </div>
              </div>
              <div className="w-5 h-5 flex items-center justify-center">
                {uploadingFile.status === 'success' && (
                  <Check size={16} className="text-green-500" />
                )}
                {uploadingFile.status === 'error' && (
                  <AlertCircle size={16} className="text-destructive" />
                )}
                {uploadingFile.status === 'uploading' && (
                  <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
