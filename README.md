# SmartCalc – All-in-One Calculator

SmartCalc is a web-based calculator application designed to provide multiple calculation tools in one place. It includes a standard calculator, unit converter, currency converter, and calculation history.

## Features

- **Standard Calculator:** Addition, subtraction, multiplication, division, percentage, and more.
- **Unit Converter:** Convert length, weight, temperature, area, volume, and time.
- **Currency Converter:** Convert between different currencies using exchange-rate data.
- **Calculation History:** Save and view previous calculations.
- **SQLite Database:** Store calculation history through the backend.
- **Light & Dark Mode:** Switch between themes.
- **Responsive Design:** Use the application on desktop, tablet, and mobile devices.

## Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js

### Database
- SQLite

## Project Structure

```text
SmartCalc/
│
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── script.js
│
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── package-lock.json
│   └── .gitignore
│
├── documentation/
│   └── Project-Documentation.pdf
│
└── README.md
```

*Adjust the folder structure above if your actual repository uses different names.*

## Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Open the Backend Folder

```bash
cd SmartCalc/backend
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Backend Server

```bash
node server.js
```

### 5. Open the Frontend

Open `index.html` in your browser or run the frontend using a local development server.

## Database

SmartCalc uses SQLite for storing calculation history.

The backend is responsible for handling database operations and providing API endpoints to the frontend.

## Future Enhancements

- Scientific calculator
- More currency options
- Advanced calculation tools
- User authentication
- Improved analytics and history management

## Project Documentation

Detailed project documentation is available in the `documentation` folder.

## Developer

**Ali Haider**

BS Software Engineering Student

## License

This project is created for educational and learning purposes.
