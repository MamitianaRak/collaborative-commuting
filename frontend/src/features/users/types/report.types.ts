export type ReportReason = 'inappropriate_behavior' | 'no_show' | 'fraud' | 'other'

export interface CreateReportData {
  reason: ReportReason
  description?: string
}
