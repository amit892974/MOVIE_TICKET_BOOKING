import { Request, Response, NextFunction } from "express";
import * as MovieService from "./movie.service";
import { getHybridRecommendations } from "./recommendation.service";
import { MovieInput } from "./movie.validation";

export const createMovie = async (req: Request<{}, {}, MovieInput>, res: Response, next: NextFunction) => {
  try { res.status(201).json({ movie: await MovieService.createMovie(req.body) }); }
  catch (error) { next(error); }
};
export const getMovies = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json({ movies: await MovieService.getAllMovies() }); }
  catch (error) { next(error); }
};
export const getMovieById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const movie = await MovieService.getMovieById(req.params.id);
    if (!movie) { res.status(404).json({ success: false, message: "Movie not found" }); return; }
    res.status(200).json({ movie });
  } catch (error) { next(error); }
};
export const getTopRecommendedMovies = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const topMovies = await getHybridRecommendations(10);
    res.status(200).json({ topMovies, strategy: "hybrid-popularity-content-recency" });
  } catch (error) { next(error); }
};
