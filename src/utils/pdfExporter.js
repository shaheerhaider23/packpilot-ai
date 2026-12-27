import {
  PACKING_CATEGORIES,
  formatDate,
  getTripStats,
} from './tripHelpers.js';

const COLORS = {
  teal: [13, 148, 136],
  tealDark: [15, 118, 110],
  slate900: [15, 23, 42],
  slate600: [71, 85, 105],
  slate500: [100, 116, 139],
  slate200: [226, 232, 240],
  slate100: [241, 245, 249],
  slate50: [248, 250, 252],
  emerald: [5, 150, 105],
  amber: [180, 83, 9],
  amberBg: [255, 251, 235],
  skyBg: [240, 249, 255],
  skyText: [3, 105, 161],
  white: [255, 255, 255],
};

/**
 * Builds a clean filename like: PackPilot_Murree_Packing_List.pdf
 */
export function buildPdfFilename(destination = 'Trip') {
  const cityPart = String(destination).split(',')[0].trim() || 'Trip';
  const safeCity = cityPart
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return `PackPilot_${safeCity || 'Trip'}_Packing_List.pdf`;
}

/**
 * Draws the shared PDF document builder so it can be reused by both
 * browser download (`exportTripToPdf`) and automated Node verification tests.
 */
export function createTripPdfDocument(trip, weatherState = null, JsPdfConstructor = null) {
  if (!trip || !Array.isArray(trip.items) || trip.items.length === 0) {
    throw new Error('No packing list items are available to export.');
  }
  if (!JsPdfConstructor) {
    throw new Error('PDF generator library failed to load.');
  }

  const doc = new JsPdfConstructor({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 18;

  let y = 0;

  const ensureSpace = (neededHeight) => {
    if (y + neededHeight > bottomLimit) {
      doc.addPage();
      y = margin + 4;
    }
  };

  // --- Header Banner ---
  doc.setFillColor(...COLORS.teal);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(...COLORS.white);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('PACKPILOT AI', margin, 11);

  doc.setFontSize(19);
  doc.text('Personalized Travel Packing List', margin, 21);

  const sourceLabel =
    trip.source === 'ai' ? 'AI-Generated List' : 'Sample Packing List';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const country = weatherState?.location?.country || trip.location?.country || '';
  const destinationTitle =
    country && !trip.destination.toLowerCase().includes(country.toLowerCase())
      ? `${trip.destination}, ${country}`
      : trip.destination;
  doc.text(`${destinationTitle}  •  ${sourceLabel}`, margin, 28);

  y = 42;

  // --- Trip Details Box ---
  doc.setFillColor(...COLORS.slate50);
  doc.setDrawColor(...COLORS.slate200);
  doc.roundedRect(margin, y, contentWidth, 24, 3, 3, 'FD');

  const colW = contentWidth / 4;
  const metaItems = [
    { label: 'DESTINATION', value: destinationTitle },
    {
      label: 'TRAVEL DATES',
      value: `${formatDate(trip.departureDate)} - ${formatDate(trip.returnDate)}`,
    },
    {
      label: 'DURATION & GROUP',
      value: `${trip.duration} ${trip.duration === 1 ? 'day' : 'days'} • ${
        trip.travellers
      } ${trip.travellers === 1 ? 'traveller' : 'travellers'}`,
    },
    { label: 'TRAVEL STYLE', value: trip.travelStyle || 'Comfortable' },
  ];

  metaItems.forEach((meta, index) => {
    const x = margin + 4 + index * colW;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...COLORS.slate500);
    doc.text(meta.label, x, y + 7);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.slate900);
    const wrapped = doc.splitTextToSize(meta.value, colW - 6);
    doc.text(wrapped.slice(0, 2), x, y + 13);
  });

  y += 30;

  // --- Packing Progress Box ---
  const stats = getTripStats(trip.items);
  doc.setFillColor(...COLORS.white);
  doc.setDrawColor(...COLORS.slate200);
  doc.roundedRect(margin, y, contentWidth, 21, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.slate900);
  doc.text('Packing Progress', margin + 4, y + 7);

  doc.setTextColor(...COLORS.tealDark);
  doc.text(`${stats.percentage}% Complete`, pageWidth - margin - 4, y + 7, {
    align: 'right',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.slate600);
  doc.text(
    `Total: ${stats.total}   |   Packed: ${stats.packed}   |   Remaining: ${stats.remaining}   |   Important Left: ${stats.importantUnpacked.length}`,
    margin + 4,
    y + 12.5
  );

  // Progress bar
  const barX = margin + 4;
  const barY = y + 15.5;
  const barW = contentWidth - 8;
  doc.setFillColor(...COLORS.slate100);
  doc.roundedRect(barX, barY, barW, 2.8, 1.4, 1.4, 'F');
  if (stats.percentage > 0) {
    doc.setFillColor(...(stats.percentage === 100 ? COLORS.emerald : COLORS.teal));
    doc.roundedRect(
      barX,
      barY,
      Math.max(3, (barW * stats.percentage) / 100),
      2.8,
      1.4,
      1.4,
      'F'
    );
  }

  y += 27;

  // --- Packing Summary ---
  const summaryText =
    trip.summary?.trim() ||
    (trip.source === 'ai'
      ? 'AI-generated packing list tailored to your destination, trip duration, and activities.'
      : 'Locally generated sample packing list based on your submitted trip details.');

  const summaryLines = doc.splitTextToSize(summaryText, contentWidth - 8);
  const summaryHeight = Math.max(15, 10 + summaryLines.length * 4.2);
  ensureSpace(summaryHeight + 4);

  doc.setFillColor(...COLORS.slate50);
  doc.setDrawColor(...COLORS.slate200);
  doc.roundedRect(margin, y, contentWidth, summaryHeight, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.slate900);
  doc.text(
    trip.source === 'ai' ? 'AI Packing Summary' : 'Packing Plan Summary (Sample)',
    margin + 4,
    y + 6
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.slate600);
  doc.text(summaryLines, margin + 4, y + 11.2);
  y += summaryHeight + 5;

  // --- Weather Summary (when available) ---
  const forecastSummary = weatherState?.forecast?.summary;
  if (forecastSummary) {
    const weatherParts = [];
    if (forecastSummary.primaryCondition) {
      weatherParts.push(`Condition: ${forecastSummary.primaryCondition}`);
    }
    if (forecastSummary.tempMin !== null && forecastSummary.tempMax !== null) {
      weatherParts.push(`Temp: ${forecastSummary.tempMin}°C to ${forecastSummary.tempMax}°C`);
    }
    if (forecastSummary.maxRainProb !== null) {
      weatherParts.push(`Max Rain Chance: ${forecastSummary.maxRainProb}%`);
    }
    if (forecastSummary.totalPrecipitation !== null) {
      weatherParts.push(`Total Precip: ${forecastSummary.totalPrecipitation} mm`);
    }
    if (forecastSummary.maxWindSpeed !== null) {
      weatherParts.push(`Max Wind: ${forecastSummary.maxWindSpeed} km/h`);
    }
    if (forecastSummary.maxUvIndex !== null) {
      weatherParts.push(`Peak UV: ${forecastSummary.maxUvIndex}`);
    }

    const weatherLines = doc.splitTextToSize(
      weatherParts.join('   •   '),
      contentWidth - 8
    );
    const weatherHeight = 10 + weatherLines.length * 4.2;
    ensureSpace(weatherHeight + 4);

    doc.setFillColor(...COLORS.skyBg);
    doc.setDrawColor(186, 230, 253);
    doc.roundedRect(margin, y, contentWidth, weatherHeight, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.skyText);
    doc.text('Destination Weather Forecast (Open-Meteo)', margin + 4, y + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.slate900);
    doc.text(weatherLines, margin + 4, y + 11.2);
    y += weatherHeight + 6;
  }

  // --- Packing Categories (All 6) ---
  for (const category of PACKING_CATEGORIES) {
    const items = trip.items.filter((item) => item.category === category);
    const displayCategory =
      category === 'Activity-Specific Items' ? 'Activity-Specific' : category;
    const packedCount = items.filter((item) => item.packed).length;

    ensureSpace(16);

    // Category heading bar
    doc.setFillColor(...COLORS.slate100);
    doc.roundedRect(margin, y, contentWidth, 7.5, 1.5, 1.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.slate900);
    doc.text(displayCategory, margin + 3.5, y + 5.1);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.slate600);
    doc.text(
      `${packedCount} / ${items.length} packed`,
      pageWidth - margin - 3.5,
      y + 5.1,
      { align: 'right' }
    );
    y += 10;

    if (items.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.slate500);
      doc.text('No items in this category.', margin + 4, y + 3);
      y += 8;
      continue;
    }

    for (const item of items) {
      const textX = margin + 9;
      const maxTitleWidth = contentWidth - 54;
      const tags = [];
      if (item.important) tags.push('[IMPORTANT]');
      if (item.isCustom) tags.push('[CUSTOM]');
      const titleText = `${item.name}${tags.length ? '  ' + tags.join(' ') : ''}`;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      const titleLines = doc.splitTextToSize(titleText, maxTitleWidth);

      const reasonLines = item.reason
        ? doc.splitTextToSize(String(item.reason), contentWidth - 18)
        : [];
      const titleHeight = titleLines.length * 4;
      const reasonStartOffset = 3.6 + (titleLines.length - 1) * 4 + 3.6;
      const rowHeight = Math.max(
        9.5,
        titleHeight + 3.4 + (reasonLines.length ? reasonLines.length * 3.6 + 1 : 0)
      );
      ensureSpace(rowHeight + 1.5);

      // Draw crisp checkbox
      const boxX = margin + 2.5;
      const boxY = y + 0.8;
      if (item.packed) {
        doc.setFillColor(...COLORS.teal);
        doc.setDrawColor(...COLORS.teal);
        doc.roundedRect(boxX, boxY, 3.6, 3.6, 0.6, 0.6, 'FD');
        doc.setDrawColor(...COLORS.white);
        doc.setLineWidth(0.5);
        doc.line(boxX + 0.7, boxY + 1.9, boxX + 1.5, boxY + 2.7);
        doc.line(boxX + 1.5, boxY + 2.7, boxX + 2.9, boxY + 1.0);
        doc.setLineWidth(0.2);
      } else {
        doc.setFillColor(...COLORS.white);
        doc.setDrawColor(...COLORS.slate500);
        doc.roundedRect(boxX, boxY, 3.6, 3.6, 0.6, 0.6, 'FD');
      }

      // Item title + tags (wrapped safely so it never overlaps Qty/Status)
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      doc.setTextColor(...(item.packed ? COLORS.slate500 : COLORS.slate900));
      doc.text(titleLines, textX, y + 3.6);

      // Right-aligned quantity + status
      const statusText = item.packed ? 'Packed' : 'Not packed';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...(item.packed ? COLORS.emerald : COLORS.slate500));
      doc.text(
        `Qty: ${item.quantity}  •  ${statusText}`,
        pageWidth - margin - 2.5,
        y + 3.6,
        { align: 'right' }
      );

      // Reason line
      if (reasonLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...COLORS.slate600);
        doc.text(reasonLines, textX, y + reasonStartOffset);
      }

      // Subtle divider
      doc.setDrawColor(...COLORS.slate100);
      doc.line(margin + 2, y + rowHeight - 0.8, pageWidth - margin - 2, y + rowHeight - 0.8);
      y += rowHeight + 0.5;
    }

    y += 3;
  }

  // --- Footer on Every Page ---
  const totalPages = doc.getNumberOfPages();
  const generatedOn = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...COLORS.slate200);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slate500);
    doc.text(
      `Generated by PackPilot AI  •  ${generatedOn}`,
      margin,
      pageHeight - 7
    );
    doc.text(`Page ${page} of ${totalPages}`, pageWidth - margin, pageHeight - 7, {
      align: 'right',
    });
  }

  return doc;
}

/**
 * Generates and downloads a formatted PDF of the currently saved trip.
 * Lazy-loads jsPDF only when the user clicks Download PDF to keep the main bundle small.
 * Does NOT make any Gemini API request.
 */
export async function exportTripToPdf(trip, weatherState = null) {
  const { jsPDF } = await import('jspdf');
  const doc = createTripPdfDocument(trip, weatherState, jsPDF);
  const filename = buildPdfFilename(trip.destination);
  doc.save(filename);
  return filename;
}
