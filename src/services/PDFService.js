import { jsPDF } from 'jspdf';

/**
 * Generates a clean, structured A4 PDF report for a developer profile.
 */
export const PDFService = {
  exportProfilePDF(userData, stats, repos, platform) {
    if (!userData || !stats) return;

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 16;
    const contentWidth = pageWidth - margin * 2;
    let y = 18;

    const checkPageBreak = (needed = 16) => {
      if (y + needed > pageHeight - 16) {
        doc.addPage();
        y = 18;
      }
    };

    const drawSectionTitle = (title) => {
      checkPageBreak(14);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(17, 17, 17);
      doc.text(title.toUpperCase(), margin, y);
      y += 2.5;
      doc.setDrawColor(220, 220, 220);
      doc.setLineWidth(0.3);
      doc.line(margin, y, pageWidth - margin, y);
      y += 6;
    };

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text('GITINSIGHT // REPORTE TÉCNICO', margin, y);
    doc.setFont('helvetica', 'normal');
    doc.text(new Date().toLocaleDateString('es-ES'), pageWidth - margin, y, { align: 'right' });
    y += 10;

    // Profile Name & Score
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(17, 17, 17);
    doc.text(userData.name || userData.login, margin, y);

    const rank = stats.activityScore > 80 ? 'Maestro' : stats.activityScore > 60 ? 'Senior' : stats.activityScore > 30 ? 'Mid-Level' : 'Junior';
    doc.setFontSize(14);
    doc.text(`${stats.activityScore}/100 (${rank})`, pageWidth - margin, y, { align: 'right' });
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(90, 90, 90);
    doc.text(`@${userData.login} · ${platform.toUpperCase()} · ${userData.html_url || ''}`, margin, y);
    y += 6;

    if (userData.bio) {
      const bioLines = doc.splitTextToSize(`"${userData.bio}"`, contentWidth);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(60, 60, 60);
      doc.text(bioLines, margin, y);
      y += bioLines.length * 5 + 3;
    }

    // Key Metrics Row
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(17, 17, 17);
    doc.text(
      `Seguidores: ${userData.followers}   |   Estrellas: ${stats.totalStars}   |   Forks: ${stats.totalForks}   |   Repositorios: ${repos.length}`,
      margin,
      y
    );
    y += 10;

    // Síntesis de IA
    if (stats.insights && stats.insights.length > 0) {
      drawSectionTitle('Síntesis de IA');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(45, 45, 45);
      stats.insights.slice(0, 6).forEach((insight) => {
        const lines = doc.splitTextToSize(`• ${insight}`, contentWidth - 2);
        checkPageBreak(lines.length * 4.8 + 2);
        doc.text(lines, margin + 1, y);
        y += lines.length * 4.8 + 2;
      });
      y += 4;
    }

    // Arquitectura de Habilidades
    if (stats.radarData && stats.radarData.length > 0) {
      drawSectionTitle('Arquitectura de Habilidades');
      doc.setFontSize(9.5);
      stats.radarData.forEach((item) => {
        checkPageBreak(7);
        const val = Math.round(item.A);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(17, 17, 17);
        doc.text(`${item.subject}:`, margin, y);
        doc.setFont('helvetica', 'normal');
        doc.text(`${val}/100`, margin + 38, y);

        // Progress bar
        doc.setFillColor(235, 235, 235);
        doc.rect(margin + 55, y - 3, 90, 3, 'F');
        doc.setFillColor(17, 17, 17);
        doc.rect(margin + 55, y - 3, (90 * Math.min(100, val)) / 100, 3, 'F');
        y += 6.5;
      });
      y += 4;
    }

    // Stack Tecnológico
    if (stats.langData && stats.langData.length > 0) {
      drawSectionTitle('Stack Tecnológico');
      const totalTech = stats.langData.reduce((acc, item) => acc + (item.value || 1), 0);
      const stackText = stats.langData
        .slice(0, 12)
        .map((t) => `${t.name} (${Math.max(1, Math.round(((t.value || 1) / totalTech) * 100))}%)`)
        .join('  ·  ');
      const stackLines = doc.splitTextToSize(stackText, contentWidth);
      checkPageBreak(stackLines.length * 5 + 4);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(45, 45, 45);
      doc.text(stackLines, margin, y);
      y += stackLines.length * 5 + 6;
    }

    // Proyectos Seleccionados
    if (repos && repos.length > 0) {
      drawSectionTitle('Proyectos Seleccionados');
      repos.slice(0, 5).forEach((repo) => {
        const desc = repo.description || (repo.language ? `Repositorio desarrollado en ${repo.language}.` : 'Sin descripción disponible.');
        const descLines = doc.splitTextToSize(desc, contentWidth - 4);
        checkPageBreak(12 + descLines.length * 4.5);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(17, 17, 17);
        doc.text(repo.name, margin, y);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(100, 100, 100);
        const meta = `${repo.language || 'N/A'}  ·  ${repo.stargazers_count} estrellas  ·  ${repo.forks_count} forks`;
        doc.text(meta, pageWidth - margin, y, { align: 'right' });
        y += 4.5;

        doc.setFontSize(9);
        doc.setTextColor(65, 65, 65);
        doc.text(descLines, margin + 2, y);
        y += descLines.length * 4.5 + 4;
      });
    }

    doc.save(`GitInsight-${userData.login}.pdf`);
  }
};
