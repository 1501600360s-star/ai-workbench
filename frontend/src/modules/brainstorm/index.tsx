import { useEffect, useState } from 'react'
import { Lightbulb, Plus, Film, Loader2, FileText, Sparkles, CheckCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useProjectStore } from '../../shared/store/projectStore'
import { useScreenwritingStore } from './store/screenwritingStore'
import { useCardStore } from './store/cardStore'
import { useCanvasStore } from '../../shared/store/canvasStore'
import StepProgressBar from './components/StepProgressBar'
import ChatArea from './components/ChatArea'
import SummaryPanel from './components/SummaryPanel'
import CardListPanel from './components/CardListPanel'
import CreateCardModal from './components/CreateCardModal'
import CardDetail from './components/CardDetail'
import GenerateWorkflowModal from './components/GenerateWorkflowModal'
import canvasApi from '../../shared/services/canvasApi'
import type { BrainstormCard, CardCreateRequest } from '../../shared/types/brainstormCard'
import type { GenerateWorkflowMode } from '../../shared/services/canvasApi'

type RightPanelTab = 'summary' | 'cards'

export default function Brainstorm() {
  const navigate = useNavigate()
  const { currentProjectId, projects, fetchProjects, createProject } = useProjectStore()
  const { setHighlightedNodes, setShouldZoomToFit } = useCanvasStore()
  const {
    currentStep,
    steps,
    messages,
    loading,
    sendingMessage,
    fetchState,
    sendMessage,
    nextStep,
    prevStep,
    goToStep,
    reset,
  } = useScreenwritingStore()
  const {
    cards,
    selectedCardId,
    loading: cardsLoading,
    fetchCards,
    createCard,
    updateCard,
    deleteCard,
    confirmCard,
    syncCard,
    selectCard,
    reset: resetCards,
  } = useCardStore()

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newProjectName, setNewProjectName] = useState('')
  const [newProjectDesc, setNewProjectDesc] = useState('')
  const [creating, setCreating] = useState(false)
  const [rightPanelTab, setRightPanelTab] = useState<RightPanelTab>('summary')
  const [showCardDetail, setShowCardDetail] = useState(false)
  const [createModalInitialContent, setCreateModalInitialContent] = useState<{
    title?: string
    content?: string
    sourceMessageId?: string
  }>({})
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [isGeneratingWorkflow, setIsGeneratingWorkflow] = useState(false)
  const [showSuccessToast, setShowSuccessToast] = useState(false)

  useEffect(() => {
    if (projects.length === 0) {
      fetchProjects()
    }
  }, [])

  useEffect(() => {
    if (currentProjectId) {
      fetchState(currentProjectId)
      fetchCards(currentProjectId)
    } else {
      reset()
      resetCards()
    }
    return () => {
      reset()
      resetCards()
    }
  }, [currentProjectId])

  const currentStepData = steps.find((s) => s.id === currentStep) || null
  const isFirstStep = currentStep === 0
  const isLastStep = currentStep === steps.length - 1 && steps.length > 0

  const selectedCard = cards.find((c) => c.id === selectedCardId) || null

  const handleSendMessage = async (message: string) => {
    if (!currentProjectId) return
    await sendMessage(currentProjectId, message)
  }

  const handleNextStep = async () => {
    if (!currentProjectId) return
    await nextStep(currentProjectId)
  }

  const handlePrevStep = async () => {
    if (!currentProjectId) return
    await prevStep(currentProjectId)
  }

  const handleStepClick = async (stepId: number) => {
    if (!currentProjectId) return
    await goToStep(currentProjectId, stepId)
  }

  const handleCreateProject = async () => {
    if (!newProjectName.trim()) return
    setCreating(true)
    try {
      await createProject(newProjectName.trim(), newProjectDesc.trim())
      setShowCreateModal(false)
      setNewProjectName('')
      setNewProjectDesc('')
    } finally {
      setCreating(false)
    }
  }

  const handleCardClick = (card: BrainstormCard) => {
    selectCard(card.id)
    setShowCardDetail(true)
  }

  const handleCloseCardDetail = () => {
    setShowCardDetail(false)
    selectCard(null)
  }

  const handleCreateCardClick = () => {
    setCreateModalInitialContent({})
    setShowCreateModal(true)
  }

  const handleCreateCard = async (data: CardCreateRequest) => {
    if (!currentProjectId) return
    await createCard(currentProjectId, data)
  }

  const handleExtractToCard = (text: string, messageId: string) => {
    const firstLine = text.split('\n')[0].slice(0, 30) || '提取内容'
    setCreateModalInitialContent({
      title: firstLine,
      content: text,
      sourceMessageId: messageId,
    })
    setRightPanelTab('cards')
    setShowCreateModal(true)
  }

  const handleUpdateCard = async (cardId: string, data: any) => {
    if (!currentProjectId) return
    await updateCard(currentProjectId, cardId, data)
  }

  const handleDeleteCard = async (cardId: string) => {
    if (!currentProjectId) return
    await deleteCard(currentProjectId, cardId)
    setShowCardDetail(false)
  }

  const handleConfirmCard = async (cardId: string) => {
    if (!currentProjectId) return
    await confirmCard(currentProjectId, cardId)
  }

  const handleSyncCard = async (cardId: string) => {
    if (!currentProjectId) return
    await syncCard(currentProjectId, cardId)
  }

  const handleGenerateWorkflow = async (mode: GenerateWorkflowMode, cardIds: string[]) => {
    if (!currentProjectId) return

    setIsGeneratingWorkflow(true)
    try {
      const result = await canvasApi.generateWorkflow(currentProjectId, {
        mode,
        include_card_ids: cardIds.length > 0 ? cardIds : undefined,
      })

      await canvasApi.saveCanvas(currentProjectId, result.canvas_data)

      const nodeIds = result.nodes.map((n) => n.id)
      setHighlightedNodes(nodeIds)
      setShouldZoomToFit(true)

      setShowGenerateModal(false)
      setShowSuccessToast(true)
      setTimeout(() => setShowSuccessToast(false), 3000)

      setTimeout(() => {
        navigate('/canvas')
      }, 500)
    } catch (error) {
      console.error('生成工作流失败:', error)
    } finally {
      setIsGeneratingWorkflow(false)
    }
  }

  if (!currentProjectId) {
    return (
      <div className="h-full p-6 flex items-center justify-center">
        <div className="max-w-2xl w-full">
          <div className="text-center mb-10">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center mx-auto mb-4">
              <Film className="text-white" size={32} />
            </div>
            <h1 className="text-3xl font-bold mb-2">编剧工作台</h1>
            <p className="text-muted-foreground">
              八步炼金流程，与 AI 一起完成你的剧本创作
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">选择一个项目开始</h2>
            {projects.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Lightbulb size={40} className="mx-auto mb-3 opacity-50" />
                <p>还没有项目</p>
                <p className="text-sm mt-1">创建你的第一个编剧项目</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {projects.map((project) => (
                  <div
                    key={project.id}
                    className="p-3 rounded-xl border border-border hover:border-orange-500/50 hover:bg-orange-500/5 cursor-pointer transition-all"
                    onClick={() => useProjectStore.getState().setCurrentProject(project.id)}
                  >
                    <div className="font-medium">{project.name}</div>
                    {project.description && (
                      <div className="text-sm text-muted-foreground mt-0.5 line-clamp-1">
                        {project.description}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 text-white font-medium hover:opacity-90 transition-all flex items-center justify-center gap-2"
          >
            <Plus size={20} />
            创建新项目
          </button>
        </div>

        {showCreateModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-card rounded-2xl border border-border p-6 w-full max-w-md">
              <h3 className="text-xl font-semibold mb-4">创建新项目</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">项目名称</label>
                  <input
                    type="text"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="输入项目名称..."
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500/50"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">项目描述（可选）</label>
                  <textarea
                    value={newProjectDesc}
                    onChange={(e) => setNewProjectDesc(e.target.value)}
                    placeholder="简要描述你的故事..."
                    rows={3}
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500/50"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-border bg-background hover:bg-muted/50 transition-all font-medium"
                >
                  取消
                </button>
                <button
                  onClick={handleCreateProject}
                  disabled={!newProjectName.trim() || creating}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium flex items-center justify-center gap-2"
                >
                  {creating && <Loader2 size={16} className="animate-spin" />}
                  创建
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-background">
      <StepProgressBar
        steps={steps}
        currentStep={currentStep}
        onStepClick={handleStepClick}
      />

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 border-r border-border">
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <Loader2 size={32} className="animate-spin text-orange-500 mx-auto mb-3" />
                <p className="text-muted-foreground">加载中...</p>
              </div>
            </div>
          ) : (
            <ChatArea
              messages={messages}
              onSendMessage={handleSendMessage}
              isLoading={sendingMessage}
              currentStepName={currentStepData?.name || ''}
              onExtractToCard={handleExtractToCard}
            />
          )}
        </div>

        <div className="w-80 flex-shrink-0 flex flex-col relative">
          <div className="flex border-b border-border bg-card">
            <button
              onClick={() => setRightPanelTab('summary')}
              className={`
                flex-1 px-4 py-3 text-sm font-medium transition-all
                flex items-center justify-center gap-2
                ${rightPanelTab === 'summary'
                  ? 'text-orange-400 border-b-2 border-orange-400 bg-orange-500/5'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }
              `}
            >
              <FileText size={16} />
              步骤摘要
            </button>
            <button
              onClick={() => setRightPanelTab('cards')}
              className={`
                flex-1 px-4 py-3 text-sm font-medium transition-all
                flex items-center justify-center gap-2
                ${rightPanelTab === 'cards'
                  ? 'text-orange-400 border-b-2 border-orange-400 bg-orange-500/5'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }
              `}
            >
              <Sparkles size={16} />
              创意卡片
            </button>
          </div>

          <div className="flex-1 overflow-hidden relative">
            <div
              className={`absolute inset-0 transition-opacity duration-200 ${
                rightPanelTab === 'summary' ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
              }`}
            >
              <SummaryPanel
                step={currentStepData}
                onNextStep={handleNextStep}
                onPrevStep={handlePrevStep}
                isLastStep={isLastStep}
                isFirstStep={isFirstStep}
                isLoading={loading}
              />
            </div>
            <div
              className={`absolute inset-0 transition-opacity duration-200 ${
                rightPanelTab === 'cards' ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
              }`}
            >
              <CardListPanel
                cards={cards}
                loading={cardsLoading}
                onCardClick={handleCardClick}
                onCreateCard={handleCreateCardClick}
                onGenerateWorkflow={() => setShowGenerateModal(true)}
              />
            </div>

            {showCardDetail && selectedCard && (
              <div className="absolute inset-0 z-20 animate-in slide-in-from-right duration-300">
                <CardDetail
                  card={selectedCard}
                  onClose={handleCloseCardDetail}
                  onUpdate={handleUpdateCard}
                  onDelete={handleDeleteCard}
                  onConfirm={handleConfirmCard}
                  onSync={handleSyncCard}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <CreateCardModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateCard}
        initialTitle={createModalInitialContent.title}
        initialContent={createModalInitialContent.content}
        sourceMessageId={createModalInitialContent.sourceMessageId}
        sourceStepId={currentStep >= 0 ? currentStep : undefined}
      />

      <GenerateWorkflowModal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        onGenerate={handleGenerateWorkflow}
        cards={cards}
        isGenerating={isGeneratingWorkflow}
      />

      {showSuccessToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-10 duration-300">
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-emerald-500/90 text-white shadow-lg shadow-emerald-500/30 backdrop-blur-sm">
            <CheckCircle size={20} />
            <span className="font-medium">工作流生成成功，正在跳转到画布...</span>
          </div>
        </div>
      )}
    </div>
  )
}
