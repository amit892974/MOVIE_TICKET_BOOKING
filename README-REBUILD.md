# Movie Ticket Booking System — Rebuild v2

A full-stack movie ticket booking application built with React, Node.js, Express, MongoDB and Redis.

## Architecture

- `frontend/`: React + Vite client
- `backend/`: Express REST API
- MongoDB: persistent users, movies, theatres, screens, shows and bookings
- Redis: short-lived seat holds and rate-limit/cache primitives

## Core booking invariant

A seat must never be confirmed for two users for the same show. Redis holds are temporary (five minutes by default); the booking service must re-check the hold owner and persist confirmed seats with a MongoDB transaction where the deployment supports replica sets. Payment confirmation is handled through verified provider webhooks, never from a client-side success flag.

## Planned modules

1. Authentication and user profiles
2. Movie catalogue and search
3. Theatres, screens, seat layouts and showtimes
4. Atomic seat holds and release
5. Booking lifecycle and payment-provider integration
6. Admin management
7. Recommendations (genre/popularity baseline, then personalized ranking)
8. Automated tests, observability and deployment

## Local prerequisites

- Node.js LTS
- MongoDB (local or Atlas)
- Redis (local or managed)

Copy `backend/.env.example` to `backend/.env`, configure the connection strings and secrets, then install dependencies in each app directory.

> This rebuild is being developed on the `rebuild-v2` branch. The existing `main` branch is preserved.
