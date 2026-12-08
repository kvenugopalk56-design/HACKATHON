import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { COLLEGE_CONFIG } from '@/config/college'

export interface PdfReportOptions {
  title: string
  academicYear: string
  semester: string
  section: string
  columns: string[]
  rows: (string | number)[][]
  filename: string
}

export function generatePdfReport(options: PdfReportOptions): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
  const generatedDate = new Date().toLocaleString()

  // Header
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text(COLLEGE_CONFIG.collegeName, 40, 40)

  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(
    `Department of ${COLLEGE_CONFIG.department} · ${COLLEGE_CONFIG.university} (${COLLEGE_CONFIG.scheme})`,
    40,
    56,
  )

  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text(options.title, 40, 80)

  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text(
    `Data Source: REAL ACADEMIC DATA   |   Academic Year: ${options.academicYear}   |   Semester: ${options.semester}   |   Section: ${options.section}   |   Generated: ${generatedDate}`,
    40,
    96,
  )

  autoTable(doc, {
    startY: 112,
    head: [options.columns],
    body:
      options.rows.length > 0
        ? options.rows
        : [['No approved records available for the selected filters.']],
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [30, 58, 138], textColor: 255 },
    didDrawPage: () => {
      const pageCount = doc.getNumberOfPages()
      const pageCurrent = doc.getCurrentPageInfo().pageNumber
      const pageHeight = doc.internal.pageSize.getHeight()
      const pageWidth = doc.internal.pageSize.getWidth()
      doc.setFontSize(8)
      doc.setTextColor(100)
      doc.text(
        `SmartEdu · ${COLLEGE_CONFIG.collegeShortName} ${COLLEGE_CONFIG.departmentCode}`,
        40,
        pageHeight - 20,
      )
      doc.text(`Page ${pageCurrent} of ${pageCount}`, pageWidth - 90, pageHeight - 20)
    },
  })

  doc.save(options.filename)
}
