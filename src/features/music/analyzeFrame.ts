import type { RenderFrame } from "../mandelbrot/types";
import type { ColumnAnalysis, FrameAnalysis, RowAnalysis } from "./types";

const COLUMN_COUNT = 24;
const ROW_COUNT = 12;

function createColumn(): ColumnAnalysis {
  return { mean: 0, variance: 0, energy: 0, density: 0 };
}

function createRow(): RowAnalysis {
  return { mean: 0, variance: 0, energy: 0 };
}

export function analyzeFrame(frame: RenderFrame): FrameAnalysis {
  const columns = Array.from({ length: COLUMN_COUNT }, createColumn);
  const rows = Array.from({ length: ROW_COUNT }, createRow);
  const columnCounts = Array.from({ length: COLUMN_COUNT }, () => 0);
  const rowCounts = Array.from({ length: ROW_COUNT }, () => 0);
  let sum = 0;
  let sumSquares = 0;
  let density = 0;
  let symmetryAccum = 0;
  let symmetryCount = 0;
  let complexity = 0;

  for (let y = 0; y < frame.height; y += 1) {
    for (let x = 0; x < frame.width; x += 1) {
      const index = y * frame.width + x;
      const value = frame.values[index];
      const columnIndex = Math.min(COLUMN_COUNT - 1, Math.floor((x / frame.width) * COLUMN_COUNT));
      const rowIndex = Math.min(ROW_COUNT - 1, Math.floor((y / frame.height) * ROW_COUNT));
      const right = x < frame.width - 1 ? frame.values[index + 1] : value;
      const below = y < frame.height - 1 ? frame.values[index + frame.width] : value;
      const energy = Math.abs(value - right) + Math.abs(value - below);

      columns[columnIndex].mean += value;
      columns[columnIndex].variance += value * value;
      columns[columnIndex].energy += energy;
      columns[columnIndex].density += value > 0.001 ? 1 : 0;
      rows[rowIndex].mean += value;
      rows[rowIndex].variance += value * value;
      rows[rowIndex].energy += energy;
      columnCounts[columnIndex] += 1;
      rowCounts[rowIndex] += 1;
      sum += value;
      sumSquares += value * value;
      density += value > 0.001 ? 1 : 0;
      complexity += energy;

      const mirrorIndex = y * frame.width + (frame.width - x - 1);
      symmetryAccum += 1 - Math.min(1, Math.abs(value - frame.values[mirrorIndex]) * 2.4);
      symmetryCount += 1;
    }
  }

  columns.forEach((column, index) => {
    const count = Math.max(1, columnCounts[index]);
    const mean = column.mean / count;
    column.mean = mean;
    column.variance = Math.sqrt(Math.max(0, column.variance / count - mean * mean));
    column.energy /= count;
    column.density /= count;
  });

  rows.forEach((row, index) => {
    const count = Math.max(1, rowCounts[index]);
    const mean = row.mean / count;
    row.mean = mean;
    row.variance = Math.sqrt(Math.max(0, row.variance / count - mean * mean));
    row.energy /= count;
  });

  const total = frame.width * frame.height;
  const brightness = sum / total;
  const contrast = Math.sqrt(Math.max(0, sumSquares / total - brightness * brightness));

  return {
    frame,
    brightness,
    contrast,
    complexity: complexity / total,
    symmetry: symmetryAccum / Math.max(1, symmetryCount),
    density: density / total,
    columns,
    rows,
  };
}
