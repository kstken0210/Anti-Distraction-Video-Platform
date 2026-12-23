'use strict';

const DEFAULT_WEIGHTS = {
  random: 0.7,
  length: 0.12,
  exitRate: 0.12,
  retention: 0.06
};

function clamp(num, min, max) {
  return Math.max(min, Math.min(max, num));
}

function round4(num) {
  return Math.round(num * 10000) / 10000;
}

function getNormalizedWeights(settings) {
  const s = settings || {};
  const rawRandom = Math.max(0, Number(s.algoRandomWeight ?? 70) || 0);
  const rawLength = Math.max(0, Number(s.algoLengthWeight ?? 12) || 0);
  const rawExit = Math.max(0, Number(s.algoExitWeight ?? 12) || 0);
  const rawRetention = Math.max(0, Number(s.algoRetentionWeight ?? 6) || 0);
  const sum = rawRandom + rawLength + rawExit + rawRetention;

  if (sum <= 0) {
    return { ...DEFAULT_WEIGHTS };
  }

  return {
    random: round4(rawRandom / sum),
    length: round4(rawLength / sum),
    exitRate: round4(rawExit / sum),
    retention: round4(rawRetention / sum)
  };
}

function summarizeVideoMetrics(video) {
  const m = (video && video.metrics) || {};
  const starts = Math.max(0, Number(m.starts) || 0);
  const totalWatchSec = Math.max(0, Number(m.totalWatchSec) || 0);
  const completions = Math.max(0, Number(m.completions) || 0);
  const postWatchExits = Math.max(0, Number(m.postWatchExits) || 0);
  const postWatchStays = Math.max(0, Number(m.postWatchStays) || 0);
  const rawBuckets = Array.isArray(m.buckets) ? m.buckets : [];
  const buckets = Array.from({ length: 10 }, (_, idx) => Math.max(0, Number(rawBuckets[idx]) || 0));

  const durationSec = Math.max(0, Number(video && video.durationSec) || 0);
  const effectiveDur = durationSec > 0 ? durationSec : 45;

  const avgWatchSec = starts > 0 ? Math.round(totalWatchSec / starts) : 0;
  const avgRetentionPct =
    starts > 0 ? clamp(Math.round((totalWatchSec / (starts * effectiveDur)) * 100), 0, 100) : 0;
  const completionRatePct =
    starts > 0 ? clamp(Math.round((completions / starts) * 100), 0, 100) : 0;

  const exitSamples = postWatchExits + postWatchStays;
  const exitRatePct = exitSamples > 0 ? Math.round((postWatchExits / exitSamples) * 100) : 0;
  const bucketsPct = buckets.map((count) =>
    starts > 0 ? clamp(Math.round((count / starts) * 100), 0, 100) : 0
  );

  return {
    starts,
    durationSec,
    totalWatchSec,
    avgWatchSec,
    avgRetentionPct,
    completions,
    completionRatePct,
    postWatchExits,
    postWatchStays,
    exitSamples,
    exitRatePct,
    buckets,
    bucketsPct
  };
}

function computeLengthScore(durationSec) {
  const dur = Math.max(0, Number(durationSec) || 0);
  if (dur <= 0) return 0;
  // Blend linear ratio (up to 30m) and log curve so short vs medium vs long all show clear separation
  const linear = Math.min(1, dur / 1800);
  const curved = Math.min(1, Math.log1p(dur / 60) / Math.log1p(30));
  return clamp(linear * 0.4 + curved * 0.6, 0, 1);
}

function rankVideosWithAlgorithm(videos, settings) {
  const weights = getNormalizedWeights(settings);
  const list = Array.isArray(videos) ? videos : [];

  const ranked = list.map((video) => {
    const summary = summarizeVideoMetrics(video);
    const randomRaw = Math.random();
    const lengthRaw = computeLengthScore(summary.durationSec);
    // Neutral 0.5 prior for brand-new videos with no telemetry yet
    const exitRaw = summary.exitSamples > 0 ? summary.exitRatePct / 100 : 0.5;
    const retentionRaw = summary.starts > 0 ? summary.avgRetentionPct / 100 : 0.5;

    const randomPart = round4(randomRaw * weights.random);
    const lengthPart = round4(lengthRaw * weights.length);
    const exitPart = round4(exitRaw * weights.exitRate);
    const retentionPart = round4(retentionRaw * weights.retention);
    const totalScore = round4(randomPart + lengthPart + exitPart + retentionPart);

    return {
      ...video,
      algoBreakdown: {
        randomRaw: round4(randomRaw),
        lengthRaw: round4(lengthRaw),
        exitRaw: round4(exitRaw),
        retentionRaw: round4(retentionRaw),
        randomPart,
        lengthPart,
        exitPart,
        retentionPart,
        totalScore,
        exitRatePct: summary.exitRatePct,
        exitSamples: summary.exitSamples,
        avgRetentionPct: summary.avgRetentionPct,
        durationSec: summary.durationSec
      }
    };
  });

  ranked.sort((a, b) => b.algoBreakdown.totalScore - a.algoBreakdown.totalScore);
  return ranked;
}

module.exports = {
  DEFAULT_WEIGHTS,
  getNormalizedWeights,
  summarizeVideoMetrics,
  rankVideosWithAlgorithm
};
