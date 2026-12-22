import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { PracticeRun } from '../types/practice';
import { computeSingleRunMetrics } from '../constants/practice';
import { THEME } from '../constants/cantilever';

export type RangeWindow = '5' | '15' | 'all';
type ChartMetric = 'totalOps' | 'avgPerMistake';
type SlideTheme = 'light' | 'dark';

interface PracticeHistoryChartProps {
  runs: PracticeRun[];
  range?: RangeWindow;
  onChangeRange?: (next: RangeWindow) => void;
  stationLabel?: string;
  avgOpsBeforeMistake?: number | null;
  longestCleanStreak?: number;
  goalLineValue?: number | null;
  onSelectRun?: (run: PracticeRun) => void;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function PracticeHistoryChart({
  runs,
  range: controlledRange,
  onChangeRange,
  stationLabel = 'Practice',
  avgOpsBeforeMistake = null,
  longestCleanStreak = 0,
  goalLineValue,
}: PracticeHistoryChartProps) {
  const { width: windowWidth } = useWindowDimensions();
  const [internalRange, setInternalRange] = useState<RangeWindow>('5');
  const range = controlledRange ?? internalRange;
  const setRange = (next: RangeWindow) => {
    if (onChangeRange) {
      onChangeRange(next);
    } else {
      setInternalRange(next);
    }
  };
  const [metric, setMetric] = useState<ChartMetric>('totalOps');
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [slideTheme, setSlideTheme] = useState<SlideTheme>('light');
  const [cleanScreenshotMode, setCleanScreenshotMode] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  // Chronological order (oldest -> newest) for left-to-right X-axis
  const chronological = useMemo(() => {
    return [...runs].sort((a, b) => {
      if (a.attemptNumber !== b.attemptNumber) {
        return a.attemptNumber - b.attemptNumber;
      }
      return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
    });
  }, [runs]);

  const visibleRuns = useMemo(() => {
    if (range === '5') return chronological.slice(-5);
    if (range === '15') return chronological.slice(-15);
    return chronological;
  }, [chronological, range]);

  const chartHeight = 196;
  const padTop = 24;
  const padBottom = 34;
  const padLeft = 40;
  const padRight = 18;
  const plotHeight = chartHeight - padTop - padBottom;

  const slotCount = Math.max(5, visibleRuns.length);
  const minViewportWidth = Math.min(windowWidth - 52, 588);
  const perSlotWidth = Math.max(
    54,
    Math.floor((minViewportWidth - padLeft - padRight) / Math.min(slotCount, 7))
  );
  const svgWidth = Math.max(
    minViewportWidth,
    padLeft + padRight + slotCount * perSlotWidth
  );

  const values = visibleRuns.map((r) => {
    if (metric === 'totalOps') return r.totalOps;
    return Math.round(computeSingleRunMetrics(r).avgOpsPerMistake * 10) / 10;
  });

  // Current average for the toggled window (Last 5 / Last 15 / All) & active metric
  const windowLabel =
    range === '5' ? 'Last 5' : range === '15' ? 'Last 15' : 'All Time';
  const activeChartAverage: number | null = useMemo(() => {
    if (visibleRuns.length === 0) return null;
    if (metric === 'avgPerMistake') {
      return avgOpsBeforeMistake !== null
        ? Math.round(avgOpsBeforeMistake * 10) / 10
        : null;
    }
    const sum = values.reduce((acc, v) => acc + v, 0);
    return Math.round((sum / values.length) * 10) / 10;
  }, [visibleRuns.length, metric, avgOpsBeforeMistake, values]);

  const rawMax = Math.max(50, goalLineValue ?? 0, activeChartAverage ?? 0, ...values);
  const yMax = Math.ceil(rawMax / 20) * 20;
  const yTicks = [0, Math.round(yMax / 2), yMax];

  const getY = (val: number, topPad = padTop, pHeight = plotHeight) =>
    topPad + pHeight - (Math.min(yMax, Math.max(0, val)) / yMax) * pHeight;

  const points = visibleRuns.map((run, idx) => {
    const x = padLeft + idx * perSlotWidth + perSlotWidth / 2;
    const val = values[idx];
    const y = getY(val);
    return { run, x, y, val, hasMistakes: run.mistakes.length > 0 };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  const metricLabel = metric === 'totalOps' ? 'Total Operations' : 'Avg Ops / Mistake';
  const slideTitle = `${stationLabel} — ${metricLabel} (${windowLabel})`;
  const slideSubtitleParts: string[] = [];
  if (activeChartAverage !== null) {
    slideSubtitleParts.push(
      `${windowLabel} Avg: ${activeChartAverage.toFixed(1)} ${
        metric === 'totalOps' ? 'ops/run' : 'ops/mistake'
      }`
    );
  }
  if (longestCleanStreak > 0) {
    slideSubtitleParts.push(`Best Streak: ${longestCleanStreak}`);
  }
  if (goalLineValue) {
    slideSubtitleParts.push(`Goal: ${goalLineValue}`);
  }
  const slideSubtitle = slideSubtitleParts.join('  •  ') || `${visibleRuns.length} run(s)`;

  /**
   * Builds a crisp, standalone, presentation-ready SVG string (suitable for Google Slides PNG/SVG export).
   */
  const buildSlideSvgMarkup = (): string => {
    const isLight = slideTheme === 'light';
    const bg = isLight ? '#FFFFFF' : '#0B0F14';
    const titleColor = isLight ? '#0F172A' : '#F8FAFC';
    const subColor = isLight ? '#475569' : '#94A3B8';
    const gridColor = isLight ? '#E2E8F0' : '#1E293B';
    const axisColor = isLight ? '#64748B' : '#94A3B8';
    const lineColor = isLight ? '#0284C7' : '#38BDF8';
    const barClean = isLight ? '#0284C7' : '#38BDF8';
    const barErr = '#D97706';
    const dotClean = isLight ? '#16A34A' : '#4ADE80';
    const dotErr = '#F59E0B';
    const goalColor = isLight ? '#059669' : '#34D399';
    const valColor = isLight ? '#0F172A' : '#F1F5F9';
    const errText = isLight ? '#DC2626' : '#FCA5A5';

    const expW = Math.max(720, 120 + slotCount * 84);
    const expH = 420;
    const eTop = 94;
    const eBottom = 64;
    const eLeft = 72;
    const eRight = 36;
    const ePlotH = expH - eTop - eBottom;
    const eSlotW = (expW - eLeft - eRight) / slotCount;

    const eGetY = (v: number) => getY(v, eTop, ePlotH);

    const gridSvg = yTicks
      .map((t) => {
        const y = eGetY(t);
        return `
          <line x1="${eLeft}" y1="${y}" x2="${expW - eRight}" y2="${y}" stroke="${gridColor}" stroke-width="1.2"/>
          <text x="${eLeft - 12}" y="${y + 5}" fill="${axisColor}" font-size="14" font-weight="600" text-anchor="end">${t}</text>
        `;
      })
      .join('');

    const goalSvg =
      goalLineValue && goalLineValue > 0
        ? `
          <line x1="${eLeft}" y1="${eGetY(goalLineValue)}" x2="${expW - eRight}" y2="${eGetY(goalLineValue)}" stroke="${goalColor}" stroke-width="2" stroke-dasharray="7,5"/>
          <text x="${expW - eRight - 4}" y="${eGetY(goalLineValue) - 8}" fill="${goalColor}" font-size="13" font-weight="700" text-anchor="end">Goal: ${goalLineValue}</text>
        `
        : '';

    const avgColor = isLight ? '#7C3AED' : '#C084FC';
    const avgSvg =
      activeChartAverage !== null && activeChartAverage > 0
        ? `
          <line x1="${eLeft}" y1="${eGetY(activeChartAverage)}" x2="${expW - eRight}" y2="${eGetY(activeChartAverage)}" stroke="${avgColor}" stroke-width="2" stroke-dasharray="4,4"/>
          <text x="${eLeft + 6}" y="${Math.max(eTop + 14, eGetY(activeChartAverage) - 7)}" fill="${avgColor}" font-size="13" font-weight="700" text-anchor="start">${escapeXml(windowLabel)} Avg: ${activeChartAverage.toFixed(1)}</text>
        `
        : '';

    const expPts = visibleRuns.map((run, idx) => {
      const x = eLeft + idx * eSlotW + eSlotW / 2;
      const val = values[idx];
      const y = eGetY(val);
      return { run, x, y, val, hasMistakes: run.mistakes.length > 0 };
    });

    const barsSvg = expPts
      .map((p) => {
        const h = Math.max(4, eTop + ePlotH - p.y);
        return `<rect x="${p.x - 18}" y="${p.y}" width="36" height="${h}" rx="6" fill="${
          p.hasMistakes ? barErr : barClean
        }" fill-opacity="0.18"/>`;
      })
      .join('');

    const polySvg =
      expPts.length > 1
        ? `<polyline points="${expPts.map((p) => `${p.x},${p.y}`).join(' ')}" fill="none" stroke="${lineColor}" stroke-width="3"/>`
        : '';

    const dotsSvg = expPts
      .map(
        (p) => `
          <circle cx="${p.x}" cy="${p.y}" r="7" fill="${p.hasMistakes ? dotErr : dotClean}" stroke="${bg}" stroke-width="2.5"/>
          <text x="${p.x}" y="${Math.max(eTop - 8, p.y - 13)}" fill="${valColor}" font-size="14" font-weight="700" text-anchor="middle">${p.val}</text>
          <text x="${p.x}" y="${expH - 34}" fill="${axisColor}" font-size="13" font-weight="700" text-anchor="middle">#${p.run.attemptNumber}</text>
          ${
            p.hasMistakes
              ? `<text x="${p.x}" y="${expH - 16}" fill="${errText}" font-size="11" font-weight="700" text-anchor="middle">${p.run.mistakes.length} err</text>`
              : `<text x="${p.x}" y="${expH - 16}" fill="${dotClean}" font-size="11" font-weight="600" text-anchor="middle">clean</text>`
          }
        `
      )
      .join('');

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${expW}" height="${expH}" viewBox="0 0 ${expW} ${expH}" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <rect width="${expW}" height="${expH}" rx="12" fill="${bg}"/>
  <text x="${eLeft}" y="38" fill="${titleColor}" font-size="22" font-weight="800">${escapeXml(slideTitle)}</text>
  <text x="${eLeft}" y="62" fill="${subColor}" font-size="14" font-weight="600">${escapeXml(slideSubtitle)}</text>
  <text x="20" y="${eTop + ePlotH / 2}" fill="${axisColor}" font-size="13" font-weight="700" text-anchor="middle" transform="rotate(-90 20 ${eTop + ePlotH / 2})">${escapeXml(metricLabel)}</text>
  ${gridSvg}
  ${goalSvg}
  ${avgSvg}
  ${barsSvg}
  ${polySvg}
  ${dotsSvg}
</svg>`;
  };

  const handleDownloadWebPng = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const svgString = buildSlideSvgMarkup();
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new window.Image();
    img.onload = () => {
      const scale = 2; // 2x Retina PNG for crisp Google Slides insertion
      const canvas = document.createElement('canvas');
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0);
        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        const slug = stationLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_');
        link.download = `cantilever_graph_${slug}.png`;
        link.href = pngUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setExportMessage('Downloaded crisp 2× PNG for Google Slides!');
        setTimeout(() => setExportMessage(null), 3200);
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handleExportSvg = async () => {
    const svgString = buildSlideSvgMarkup();
    const slug = stationLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const filename = `cantilever_graph_${slug}.svg`;

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = filename;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setExportMessage('Downloaded vector SVG!');
      setTimeout(() => setExportMessage(null), 3200);
      return;
    }

    try {
      await Share.share({
        title: filename,
        message: svgString,
      });
    } catch (err) {
      console.warn('SVG share failed:', err);
    }
  };

  // Slide preview colors
  const isLightSlide = slideTheme === 'light';
  const slideBg = isLightSlide ? '#FFFFFF' : '#0B0F14';
  const slideTitleColor = isLightSlide ? '#0F172A' : '#F8FAFC';
  const slideSubColor = isLightSlide ? '#475569' : '#94A3B8';
  const slideGridColor = isLightSlide ? '#E2E8F0' : '#1E293B';
  const slideAxisColor = isLightSlide ? '#64748B' : '#94A3B8';
  const slideValColor = isLightSlide ? '#0F172A' : '#E2E8F0';
  const slideLineColor = isLightSlide ? '#0284C7' : '#38BDF8';
  const slideDotClean = isLightSlide ? '#16A34A' : '#4ADE80';
  const slideGoalColor = isLightSlide ? '#059669' : '#34D399';
  const slideErrText = isLightSlide ? '#DC2626' : '#FCA5A5';

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Run History Graph</Text>
          <Text style={styles.subtitle}>
            {windowLabel}
            {activeChartAverage !== null
              ? ` • Avg: ${activeChartAverage.toFixed(1)}`
              : ''}
            {' • Y: '}
            {metric === 'totalOps' ? 'Total Ops' : 'Avg Ops / Mistake'}
          </Text>
        </View>

        {visibleRuns.length > 0 && (
          <Pressable
            onPress={() => {
              setCleanScreenshotMode(false);
              setExportMessage(null);
              setExportModalOpen(true);
            }}
            style={styles.slideExportBtn}
          >
            <Text style={styles.slideExportBtnText}>Export Graph</Text>
          </Pressable>
        )}
      </View>

      {/* Controls: Metric Toggle + Expandable Range (Last 5 / Last 15 / All) */}
      <View style={styles.controlsRow}>
        <View style={styles.pillGroup}>
          <Pressable
            onPress={() => setMetric('totalOps')}
            style={[styles.pill, metric === 'totalOps' && styles.pillActive]}
          >
            <Text style={[styles.pillText, metric === 'totalOps' && styles.pillTextActive]}>
              Total Ops
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMetric('avgPerMistake')}
            style={[styles.pill, metric === 'avgPerMistake' && styles.pillActive]}
          >
            <Text style={[styles.pillText, metric === 'avgPerMistake' && styles.pillTextActive]}>
              Ops / Mistake
            </Text>
          </Pressable>
        </View>

        <View style={styles.pillGroup}>
          {(['5', '15', 'all'] as RangeWindow[]).map((r) => {
            const active = range === r;
            const label = r === 'all' ? `All (${chronological.length})` : `Last ${r}`;
            return (
              <Pressable
                key={r}
                onPress={() => setRange(r)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {visibleRuns.length === 0 ? (
        <View style={styles.emptyChart}>
          <Text style={styles.emptyChartText}>
            No runs logged for this filter yet. Complete a run or add archival data to plot your trend.
          </Text>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={visibleRuns.length > 6}>
          <Svg width={svgWidth} height={chartHeight}>
            {yTicks.map((tick) => {
              const y = getY(tick);
              return (
                <React.Fragment key={tick}>
                  <Line
                    x1={padLeft}
                    y1={y}
                    x2={svgWidth - padRight}
                    y2={y}
                    stroke="#1E293B"
                    strokeWidth={1}
                  />
                  <SvgText
                    x={padLeft - 6}
                    y={y + 4}
                    fill="#64748B"
                    fontSize={10}
                    fontWeight="600"
                    textAnchor="end"
                  >
                    {tick}
                  </SvgText>
                </React.Fragment>
              );
            })}

            {goalLineValue !== undefined && goalLineValue !== null && goalLineValue > 0 && (
              <>
                <Line
                  x1={padLeft}
                  y1={getY(goalLineValue)}
                  x2={svgWidth - padRight}
                  y2={getY(goalLineValue)}
                  stroke="#10B981"
                  strokeOpacity={0.7}
                  strokeWidth={1.3}
                  strokeDasharray="4,3"
                />
                <SvgText
                  x={svgWidth - padRight - 2}
                  y={getY(goalLineValue) - 4}
                  fill="#34D399"
                  fontSize={9}
                  fontWeight="700"
                  textAnchor="end"
                >
                  Goal {goalLineValue}
                </SvgText>
              </>
            )}

            {activeChartAverage !== null && activeChartAverage > 0 && (
              <>
                <Line
                  x1={padLeft}
                  y1={getY(activeChartAverage)}
                  x2={svgWidth - padRight}
                  y2={getY(activeChartAverage)}
                  stroke="#C084FC"
                  strokeOpacity={0.85}
                  strokeWidth={1.4}
                  strokeDasharray="3,3"
                />
                <SvgText
                  x={padLeft + 4}
                  y={Math.max(12, getY(activeChartAverage) - 4)}
                  fill="#D8B4FE"
                  fontSize={9}
                  fontWeight="700"
                  textAnchor="start"
                >
                  {windowLabel} Avg {activeChartAverage.toFixed(1)}
                </SvgText>
              </>
            )}

            {points.map((p) => {
              const barH = Math.max(2, padTop + plotHeight - p.y);
              return (
                <Rect
                  key={`bar-${p.run.id}`}
                  x={p.x - 10}
                  y={p.y}
                  width={20}
                  height={barH}
                  rx={4}
                  fill={p.hasMistakes ? '#F59E0B' : '#38BDF8'}
                  fillOpacity={0.18}
                />
              );
            })}

            {points.length > 1 && (
              <Polyline
                points={polylinePoints}
                fill="none"
                stroke="#38BDF8"
                strokeWidth={2}
              />
            )}

            {points.map((p) => (
              <React.Fragment key={p.run.id}>
                <Circle
                  cx={p.x}
                  cy={p.y}
                  r={5}
                  fill={p.hasMistakes ? '#F59E0B' : '#4ADE80'}
                  stroke="#090C10"
                  strokeWidth={1.5}
                />
                <SvgText
                  x={p.x}
                  y={Math.max(12, p.y - 9)}
                  fill="#E2E8F0"
                  fontSize={10}
                  fontWeight="700"
                  textAnchor="middle"
                >
                  {p.val}
                </SvgText>
                <SvgText
                  x={p.x}
                  y={chartHeight - 14}
                  fill="#94A3B8"
                  fontSize={10}
                  fontWeight="700"
                  textAnchor="middle"
                >
                  #{p.run.attemptNumber}
                </SvgText>
                {p.hasMistakes && (
                  <SvgText
                    x={p.x}
                    y={chartHeight - 3}
                    fill="#FCA5A5"
                    fontSize={8}
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    {p.run.mistakes.length} err
                  </SvgText>
                )}
              </React.Fragment>
            ))}

            {visibleRuns.length < 5 &&
              Array.from({ length: 5 - visibleRuns.length }, (_, idx) => {
                const slotIdx = visibleRuns.length + idx;
                const x = padLeft + slotIdx * perSlotWidth + perSlotWidth / 2;
                return (
                  <SvgText
                    key={`empty-${slotIdx}`}
                    x={x}
                    y={chartHeight - 14}
                    fill="#334155"
                    fontSize={10}
                    fontWeight="600"
                    textAnchor="middle"
                  >
                    —
                  </SvgText>
                );
              })}
          </Svg>
        </ScrollView>
      )}

      {/* Slide-Ready Export Modal (Google Slides PNG / SVG / Clean Capture) */}
      <Modal
        visible={exportModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setExportModalOpen(false)}
      >
        <Pressable
          style={[
            styles.modalBackdrop,
            cleanScreenshotMode && {
              backgroundColor: isLightSlide ? '#FFFFFF' : '#090C10',
            },
          ]}
          onPress={() => {
            if (cleanScreenshotMode) setCleanScreenshotMode(false);
          }}
        >
          <View
            style={[
              styles.modalCard,
              cleanScreenshotMode && {
                backgroundColor: 'transparent',
                borderWidth: 0,
                padding: 8,
              },
            ]}
          >
            {!cleanScreenshotMode && (
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>Export Graph for Slides</Text>
                  <Text style={styles.modalSub}>
                    Light theme is formatted cleanly for white Google Slides decks.
                  </Text>
                </View>
                <Pressable
                  onPress={() => setExportModalOpen(false)}
                  style={styles.closeBtn}
                >
                  <Text style={styles.closeText}>✕</Text>
                </Pressable>
              </View>
            )}

            {!cleanScreenshotMode && (
              <View style={styles.themeToggleRow}>
                <Pressable
                  onPress={() => setSlideTheme('light')}
                  style={[
                    styles.themeBtn,
                    slideTheme === 'light' && styles.themeBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.themeBtnText,
                      slideTheme === 'light' && styles.themeBtnTextActive,
                    ]}
                  >
                    ☀ Light Slide (White)
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setSlideTheme('dark')}
                  style={[
                    styles.themeBtn,
                    slideTheme === 'dark' && styles.themeBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.themeBtnText,
                      slideTheme === 'dark' && styles.themeBtnTextActive,
                    ]}
                  >
                    🌙 Dark Slide
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Presentation-Formatted Chart Preview */}
            <View
              style={[
                styles.slideCanvas,
                { backgroundColor: slideBg },
                isLightSlide && { borderColor: '#CBD5E1' },
              ]}
            >
              <Text style={[styles.slideChartTitle, { color: slideTitleColor }]}>
                {slideTitle}
              </Text>
              <Text style={[styles.slideChartSub, { color: slideSubColor }]}>
                {slideSubtitle}
              </Text>

              <ScrollView horizontal showsHorizontalScrollIndicator={visibleRuns.length > 6}>
                <Svg width={svgWidth} height={chartHeight}>
                  {yTicks.map((tick) => {
                    const y = getY(tick);
                    return (
                      <React.Fragment key={tick}>
                        <Line
                          x1={padLeft}
                          y1={y}
                          x2={svgWidth - padRight}
                          y2={y}
                          stroke={slideGridColor}
                          strokeWidth={1}
                        />
                        <SvgText
                          x={padLeft - 6}
                          y={y + 4}
                          fill={slideAxisColor}
                          fontSize={10}
                          fontWeight="600"
                          textAnchor="end"
                        >
                          {tick}
                        </SvgText>
                      </React.Fragment>
                    );
                  })}

                  {goalLineValue !== undefined &&
                    goalLineValue !== null &&
                    goalLineValue > 0 && (
                      <>
                        <Line
                          x1={padLeft}
                          y1={getY(goalLineValue)}
                          x2={svgWidth - padRight}
                          y2={getY(goalLineValue)}
                          stroke={slideGoalColor}
                          strokeWidth={1.5}
                          strokeDasharray="5,4"
                        />
                        <SvgText
                          x={svgWidth - padRight - 2}
                          y={getY(goalLineValue) - 5}
                          fill={slideGoalColor}
                          fontSize={10}
                          fontWeight="700"
                          textAnchor="end"
                        >
                          Goal {goalLineValue}
                        </SvgText>
                      </>
                    )}

                  {activeChartAverage !== null && activeChartAverage > 0 && (
                    <>
                      <Line
                        x1={padLeft}
                        y1={getY(activeChartAverage)}
                        x2={svgWidth - padRight}
                        y2={getY(activeChartAverage)}
                        stroke={isLightSlide ? '#7C3AED' : '#C084FC'}
                        strokeWidth={1.5}
                        strokeDasharray="3,3"
                      />
                      <SvgText
                        x={padLeft + 4}
                        y={Math.max(12, getY(activeChartAverage) - 5)}
                        fill={isLightSlide ? '#7C3AED' : '#D8B4FE'}
                        fontSize={10}
                        fontWeight="700"
                        textAnchor="start"
                      >
                        {windowLabel} Avg {activeChartAverage.toFixed(1)}
                      </SvgText>
                    </>
                  )}

                  {points.map((p) => {
                    const barH = Math.max(2, padTop + plotHeight - p.y);
                    return (
                      <Rect
                        key={`slide-bar-${p.run.id}`}
                        x={p.x - 10}
                        y={p.y}
                        width={20}
                        height={barH}
                        rx={4}
                        fill={p.hasMistakes ? '#F59E0B' : slideLineColor}
                        fillOpacity={0.2}
                      />
                    );
                  })}

                  {points.length > 1 && (
                    <Polyline
                      points={polylinePoints}
                      fill="none"
                      stroke={slideLineColor}
                      strokeWidth={2.2}
                    />
                  )}

                  {points.map((p) => (
                    <React.Fragment key={`slide-pt-${p.run.id}`}>
                      <Circle
                        cx={p.x}
                        cy={p.y}
                        r={5}
                        fill={p.hasMistakes ? '#F59E0B' : slideDotClean}
                        stroke={slideBg}
                        strokeWidth={1.6}
                      />
                      <SvgText
                        x={p.x}
                        y={Math.max(12, p.y - 9)}
                        fill={slideValColor}
                        fontSize={10}
                        fontWeight="700"
                        textAnchor="middle"
                      >
                        {p.val}
                      </SvgText>
                      <SvgText
                        x={p.x}
                        y={chartHeight - 14}
                        fill={slideAxisColor}
                        fontSize={10}
                        fontWeight="700"
                        textAnchor="middle"
                      >
                        #{p.run.attemptNumber}
                      </SvgText>
                      {p.hasMistakes && (
                        <SvgText
                          x={p.x}
                          y={chartHeight - 3}
                          fill={slideErrText}
                          fontSize={8}
                          fontWeight="700"
                          textAnchor="middle"
                        >
                          {p.run.mistakes.length} err
                        </SvgText>
                      )}
                    </React.Fragment>
                  ))}
                </Svg>
              </ScrollView>
            </View>

            {exportMessage && !cleanScreenshotMode && (
              <Text style={styles.exportSuccessText}>{exportMessage}</Text>
            )}

            {!cleanScreenshotMode ? (
              <View style={styles.modalActions}>
                {Platform.OS === 'web' ? (
                  <>
                    <Pressable
                      onPress={handleDownloadWebPng}
                      style={styles.primaryExportBtn}
                    >
                      <Text style={styles.primaryExportBtnText}>
                        ⬇ Download Hi-Res PNG (Google Slides)
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={handleExportSvg}
                      style={styles.secondaryExportBtn}
                    >
                      <Text style={styles.secondaryExportBtnText}>
                        ⬇ Download Vector SVG
                      </Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Pressable
                      onPress={() => setCleanScreenshotMode(true)}
                      style={styles.primaryExportBtn}
                    >
                      <Text style={styles.primaryExportBtnText}>
                        Full-Screen Clean Slide View (Screenshot)
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={handleExportSvg}
                      style={styles.secondaryExportBtn}
                    >
                      <Text style={styles.secondaryExportBtnText}>
                        Share Vector SVG (Drive / Email / PC)
                      </Text>
                    </Pressable>
                  </>
                )}
              </View>
            ) : (
              <Text
                style={[
                  styles.cleanHint,
                  { color: isLightSlide ? '#94A3B8' : '#475569' },
                ]}
              >
                Take a screenshot for Google Slides • Tap anywhere to exit
              </Text>
            )}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: '#131820',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 14,
    padding: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    color: THEME.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  subtitle: {
    color: THEME.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  slideExportBtn: {
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderWidth: 1,
    borderColor: '#38BDF8',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  slideExportBtnText: {
    color: '#7DD3FC',
    fontSize: 11,
    fontWeight: '800',
  },
  controlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 10,
    marginBottom: 8,
  },
  pillGroup: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: '#090C10',
    borderRadius: 8,
    padding: 3,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  pillActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
  },
  pillText: {
    color: THEME.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  pillTextActive: {
    color: '#7DD3FC',
  },
  emptyChart: {
    paddingVertical: 28,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  emptyChartText: {
    color: THEME.textMuted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 640,
    backgroundColor: THEME.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 16,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  modalTitle: {
    color: THEME.textPrimary,
    fontSize: 17,
    fontWeight: '900',
  },
  modalSub: {
    color: THEME.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: THEME.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: THEME.textSecondary,
    fontSize: 15,
    fontWeight: '700',
  },
  themeToggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  themeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#090C10',
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
  },
  themeBtnActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderColor: '#38BDF8',
  },
  themeBtnText: {
    color: THEME.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  themeBtnTextActive: {
    color: '#7DD3FC',
  },
  slideCanvas: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 14,
  },
  slideChartTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  slideChartSub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
    marginBottom: 8,
  },
  exportSuccessText: {
    color: '#4ADE80',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  modalActions: {
    gap: 10,
  },
  primaryExportBtn: {
    backgroundColor: '#0284C7',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryExportBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryExportBtn: {
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryExportBtnText: {
    color: THEME.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  cleanHint: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 6,
  },
});
