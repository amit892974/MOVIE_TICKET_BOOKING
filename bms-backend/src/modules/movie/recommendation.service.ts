import dayjs from "dayjs";
import { MovieModel } from "./movie.model";

/**
 * Hybrid ranking combines popularity (rating + vote confidence) with
 * content signals (genre diversity and recency). It deliberately avoids
 * treating a high rating with only a handful of votes as the top result.
 */
export const getHybridRecommendations = async (limit = 10) => {
  const movies = await MovieModel.find().lean();
  const now = dayjs();

  const ranked = movies.map((movie: any) => {
    const votes = Math.max(0, Number(movie.votes || 0));
    const rating = Math.max(0, Math.min(10, Number(movie.rating || 0)));
    const confidence = votes / (votes + 1000);
    const popularity = (rating / 10) * confidence;
    const genres = Array.isArray(movie.genre) ? movie.genre : [];
    const contentScore = Math.min(new Set(genres).size / 4, 1);
    const releaseAgeDays = Math.max(0, now.diff(dayjs(movie.releaseDate), "day"));
    const freshness = Math.exp(-releaseAgeDays / 365);
    const score = 0.55 * popularity + 0.25 * contentScore + 0.20 * freshness;

    return { ...movie, recommendationScore: Number(score.toFixed(4)) };
  });

  return ranked
    .sort((a, b) => b.recommendationScore - a.recommendationScore)
    .slice(0, limit);
};
