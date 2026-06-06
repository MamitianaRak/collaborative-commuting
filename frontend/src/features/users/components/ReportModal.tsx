import { useState } from 'react'
import { Card, Button } from '../../../shared/components'
import { reportService } from '../services/report.service'
import type { ReportReason } from '../types/report.types'

interface ReportModalProps {
  isOpen: boolean
  onClose: () => void
  userId: string
  userName: string
}

const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'inappropriate_behavior', label: 'Comportement inapproprié' },
  { value: 'no_show', label: 'Non-présentation' },
  { value: 'fraud', label: 'Fraude' },
  { value: 'other', label: 'Autre' },
]

const ReportModal = ({ isOpen, onClose, userId, userName }: ReportModalProps) => {
  const [selectedReason, setSelectedReason] = useState<ReportReason | null>(null)
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleClose = () => {
    setSelectedReason(null)
    setDescription('')
    setError(null)
    setSuccess(false)
    onClose()
  }

  const handleSubmit = async () => {
    if (!selectedReason) {
      setError('Veuillez selectionner une raison.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      await reportService.reportUser(userId, selectedReason, description || undefined)
      setSuccess(true)
    } catch {
      setError('Une erreur est survenue. Veuillez reessayer.')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 px-4">
      <div className="w-full max-w-md">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Signaler {userName}</h2>
            <button
              type="button"
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 text-xl leading-none"
            >
              &times;
            </button>
          </div>

          {success ? (
            <div>
              <div className="mb-4 rounded-lg bg-green-50 border border-green-200 p-4 text-sm text-green-700">
                Signalement envoyé avec succès. Merci de contribuer à la sécurité de la communauté.
              </div>
              <Button onClick={handleClose} className="w-full">
                Fermer
              </Button>
            </div>
          ) : (
            <>
              <p className="mb-4 text-sm text-gray-600">
                Selectionnez la raison du signalement :
              </p>

              <div className="mb-4 space-y-2">
                {REPORT_REASONS.map((reason) => (
                  <label
                    key={reason.value}
                    data-testid={`reason-${reason.value}`}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 p-3 hover:bg-gray-50"
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      value={reason.value}
                      checked={selectedReason === reason.value}
                      onChange={() => setSelectedReason(reason.value)}
                      className="h-4 w-4 text-primary-600"
                    />
                    <span className="text-sm text-gray-700">{reason.label}</span>
                  </label>
                ))}
              </div>

              <div className="mb-4">
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Description (optionnel)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Decrivez le probleme rencontre..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>

              {error && (
                <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <Button
                  variant="secondary"
                  onClick={handleClose}
                  className="flex-1"
                  disabled={loading}
                >
                  Annuler
                </Button>
                <Button
                  variant="danger"
                  onClick={handleSubmit}
                  className="flex-1"
                  disabled={loading || !selectedReason}
                  data-testid="submit-report"
                >
                  {loading ? 'Envoi...' : 'Signaler'}
                </Button>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}

export default ReportModal
