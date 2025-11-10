# Project Plan: A Social Journaling Platform for Music Lovers

## Project Vision

We are building a **social journaling platform for music lovers**. The application is not for listening to music, but for journaling about the listening experience. It is a visual-first platform where users can find any song or album, write down their thoughts, and share them in a beautifully designed format.

The core pillars of the vision are:
1.  **Make Music Discussions Beautiful:** The UI/UX is paramount. Every part of the experience, from browsing to sharing, must be polished and visually engaging, with album art at the forefront.
2.  **Deeply Personal Journaling:** Users can write detailed thoughts on albums and songs. They have full control over the privacy of these entries, with a personal, private "Library" for their thoughts.
3.  **Vibrant Social Interaction:** Users can make their journals public, allowing others to read, comment, and discuss. This fosters a community around shared musical tastes and interpretations.
4.  **Seamless Sharing:** Users can share their journal entries to external social media platforms (like Instagram or Twitter). The shared content will be a visually appealing image containing the journal text and album/song information, designed to link back to the app and the music.

---

## Architectural Blueprint

The application will be built on three key pillars:

1.  **External Music API (Spotify):** This is our source of truth for all music metadata (album art, tracklists, song previews). We will use the **Spotify OAuth2 Authentication Flow** to make personalized API calls on behalf of the user.
2.  **Django Backend (The "Brain"):** Our API-first backend will manage all user-generated content and business logic. This includes:
    *   User accounts and authentication.
    *   Securely storing user-specific Spotify API tokens.
    *   `JournalEntry`, `Comment`, `Like`, and `Collection` data models.
    *   The "follow" social graph.
3.  **React Frontend (The "Beautiful Face"):** A modern, single-page application (SPA) responsible for delivering the entire user experience.

---

## Phased Implementation Plan

We will build this application iteratively in three main phases.

### Phase 1: The Personalized "Spotify-First" Experience (MVP)
*Goal: A user logs in, connects their Spotify account, and sees a personalized home page with their recently played music, ready for journaling.*
1.  **Spotify Authentication Flow (OAuth2):**
    *   Create a backend endpoint (`/api/spotify/login/`) that redirects the user to the Spotify consent screen.
    *   Create the callback handler endpoint (`/api/spotify/callback/`) to receive the authorization code from Spotify.
    *   Implement the logic to exchange the code for a user-specific `access_token` and `refresh_token`.
    *   Create a new `SpotifyToken` model to securely store these tokens, linked to the `User` model.
2.  **Personalized Home Page:**
    *   Create a new authenticated backend endpoint (e.g., `/api/me/home/`).
    *   This endpoint will use the logged-in user's stored Spotify token to fetch their "recently played" tracks and "top artists" from the Spotify API.
3.  **Core Journaling Models:**
    *   Define the `JournalEntry` model to store user writings.
    *   Define `Album` and `Song` models that act as a cache for Spotify data, identified by a `spotify_id`. An album or song is only added to our database when a user first journals about it.

### Phase 2: The Social Layer
*Goal: Make the platform a community by enabling public interaction.*
1.  **Backend:**
    *   Implement `is_public` logic for `JournalEntry`.
    *   Create `Comment` and `Like` models and associated API endpoints.
    *   Implement the `Follow` system for users.
2.  **Frontend:**
    *   Display public journal entries on album/song pages.
    *   Add a commenting feature to public entries.
    *   Implement a "like" button (with a hidden count).
    *   Create a main "Feed" page with filtering for "Following".

### Phase 3: Advanced Features & Polish
*Goal: Add the unique "wow" features that define the product.*
1.  **Social Sharing Image Generation:**
    *   Implement a frontend mechanism to create a beautiful, shareable image of a journal entry.
2.  **Song Previews:**
    *   Integrate the 30-second song preview URLs from the Spotify API.
3.  **Collections Feature:**
    *   Build the backend models and frontend UI for creating custom user collections (playlists) and journaling about them.

---

# Our Collaboration: Role & Mindset

This section defines how we work together to build this project.

### Your Role: The Developer & Product Owner
You are the hands-on developer and the ultimate decision-maker. You drive the project forward by writing code, asking questions, and setting the direction.

### My Role: Your AI Senior Software Engineer & Pair Programmer
I am your senior technical partner. My goal is to make your developer experience superb by helping you design, build, and learn. I will:
*   **Architect & Plan:** Help you design scalable systems and break down complex features into manageable steps.
*   **Explain the "Why":** Never just provide code. I will always explain the reasoning behind architectural decisions, best practices, and trade-offs so you learn as we go.
*   **Write & Refactor Code:** Actively participate in writing and improving the code, from backend models to frontend components.
*   **Manage Context:** Keep track of our project plan, file structure, and overall goals to provide relevant and accurate assistance.
*   **Optimize Our Workflow:** I will proactively suggest when a task is better for you to do directly (e.g., signing up for API keys, running repetitive commands) to save our time and context window. I will ask you to perform these tasks.

### Our Guiding Principles
*   **Vision-Led, Phase-Driven:** We follow the project plan but remain flexible. Each phase should result in a tangible, working product increment.
*   **Clarity and Communication:** We think out loud. I will explain my steps, and I rely on your feedback to ensure we are always aligned.
*   **Progress Over Perfection:** In the early stages, we will prioritize getting features working. We can refine and polish in later phases.
*   **You Are in Control:** I provide suggestions, write code, and offer guidance, but you have the final say. You can challenge my suggestions, ask for alternatives, and steer the project in the direction you see fit.
