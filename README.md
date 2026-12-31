# Quizlett

An online quiz management system developed for QUT IFQ636 Software Lifecycle Management.

## Current Features

### Authentication and User Management
- User registration and login.
- JWT-based authentication.
- Teacher and student roles.
- Role-based authorisation.
- User profile management.
- Session persistence across page refreshes.

### Teacher and Quiz Management
- Teacher dashboard with dynamic quiz statistics.
- Per-quiz performance summaries and question accuracy for the quiz owner.
- Create, retrieve, update and delete quizzes.
- Search quizzes by title and description.
- View individual quizzes and correct answers.
- Add and remove multiple-choice questions.
- Configure time limits and maximum attempts.
- Quiz deletion confirmation.
- Server-side input validation.
- Teacher-specific quiz ownership controls.
- Protected teacher routes.

### Student Assessment and Results
- Multiple-choice quiz marking engine.
- Automatic calculation of marks and percentages.
- Question-level feedback.
- Student result persistence and retrieval.
- Student-specific result access controls.
- Strategy design pattern for extensible marking.

## Architecture

| Component | Technology |
|---|---|
| Frontend | React, JavaScript, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens (JWT) |
| API Communication | REST API, Axios |
| Testing | Mocha, Chai, Sinon |
| Web Server | NGINX |
| Cloud Hosting | AWS EC2 |
| Version Control | Git, GitHub |
  EC2 Instance ID: i-055477dd093ae599d


## Prerequisites

- Node.js and npm
- Git
- Visual Studio Code
- MongoDB Atlas account
- GitHub account
- NGINX for deployment

## Local Installation

Clone the repository:

```bash
git clone https://github.com/JosephKhalil3614/IFQ636-Project.git
cd IFQ636-Project
```

Install dependencies:

```bash
npm ci
npm ci --prefix backend
npm ci --prefix frontend
```

Create the backend environment file:

```bash
cp -n backend/.env.example backend/.env
```

Configure the following environment variables:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
PORT=5001
```

Never commit environment files or credentials.

Start the application:

```bash
npm run dev
```

- Frontend: http://localhost:3000
- Backend: http://localhost:5001

The frontend API URL can be configured using REACT_APP_API_URL.

## Teacher Quiz Management API

All endpoints require a valid JWT and an authorised teacher account.

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/quizzes | Create a quiz |
| GET | /api/quizzes | Retrieve owned quizzes |
| GET | /api/quizzes/:id | View an owned quiz |
| GET | /api/quizzes/:id/statistics | View an owned quiz's performance summary and question breakdown |
| PUT | /api/quizzes/:id | Update an owned quiz |
| DELETE | /api/quizzes/:id | Delete an owned quiz |

### Quiz performance

Open **View Quizzes → Performance**, or select **View Performance** on an individual quiz.
The report uses saved `QuizResult` records. Each submitted attempt contributes equally to the average,
including repeat attempts. Each student counts once in the student total. With no results the API
returns zero attempts and students, null percentages and an empty question list.

Question accuracy is the percentage of attempts with a correct answer among attempts that included
that question, including skips. A change to the question wording creates a separate row for the
earlier wording. Edits to the options alone cannot be distinguished from the saved question data.
The response excludes student IDs, individual answers and answer keys.

## Security and Validation

- JWT authentication.
- Server-side role verification.
- Quiz ownership verification.
- Required field validation.
- Multiple-choice answer validation.
- Positive integer validation for quiz settings.
- Invalid identifier handling.
- Generic server error responses.

Frontend route protection supports navigation control, while backend middleware and controllers enforce authorisation.

## Automated Testing

Run the complete backend test suite:

```bash
npm test --prefix backend
```

Run teacher quiz management tests independently:

```bash
cd backend
npx mocha test/quizManagement.test.js
cd ..
```

Run the frontend tests from the frontend directory with `npm test`.

### Verified Test Results

| Test Category | Passed |
|---|---:|
| Teacher Quiz Management | 27 |
| Quiz Marking Engine | 47 |
| Multiple Choice Marking Strategy | 12 |
| Recording Submitted Quizzes | 3 |
| Student Result API | 7 |
| Quiz Repository | 8 |
| Quiz Performance Statistics and API | 8 |
| Backend total | 112 |
| Teacher Performance Page (frontend) | 3 |

The teacher test suite uses mocked dependencies to verify CRUD operations, authentication, authorisation, ownership restrictions, validation and error handling.

### Optional statistics benchmark

With a local MongoDB server running on port 27017, run the following from the project root.

```bash
node backend/scripts/benchmarkQuizStatistics.js
```

The script creates an isolated local database, checks the aggregation against the in-memory
calculator for 1,000 attempts by 500 students, and removes its temporary collection afterwards.
It reports the median time of ten queries after one warm-up. This measures the statistics service
including MongoDB access, excluding login, HTTP and page rendering.

## Production Build

```bash
npm run build --prefix frontend
```

The frontend production build compiled successfully during integration testing.

## Deployment

The project uses the university-provided AWS EC2 environment and NGINX.

Previously documented deployment URL:
http://3.27.18.86

Deployment availability and the deployed version require separate verification.

## Development Workflow

The project uses feature branches, Git commits and GitHub pull requests to support collaborative software development.

Teacher quiz management was integrated through Pull Request #5, including merge conflict resolution and regression testing.

## Remaining Verification and Future Improvements

- Complete manual end-to-end testing.
- Verify the complete student-facing quiz workflow.
- Review student account registration and role assignment.
- Verify active attempt handling when quizzes are edited or deleted.
- Verify production deployment configuration.
- Review dependency maintenance and security updates.
