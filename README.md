# Purdue Nutrition Calculation App

## Overview

The Purdue Nutrition Calculation App is a research project developed through Purdue University's Vertically Integrated Projects (VIP) program. The project aims to simplify dietary tracking by combining computer vision, image processing, nutritional databases, and mobile application development into a single platform.

The long-term objective is to allow users to capture a top-down image of a meal served at a Purdue Dining & Culinary location and automatically receive an estimate of the meal's nutritional content. By integrating machine learning with dining hall menu information and nutritional databases, the application seeks to reduce the amount of manual effort typically required for dietary logging.

---

## Project Objectives

The primary goals of the project are to:

- Develop an intuitive mobile application for dietary tracking.
- Integrate Purdue Dining menu and nutritional information into a searchable database.
- Utilize computer vision to recognize multiple food items from a single image.
- Estimate nutritional information including calories, macronutrients, and selected micronutrients.
- Store meal history to allow users to monitor dietary trends over time.
- Create a scalable architecture that can support future machine learning improvements.

---

## Current Status

The current stage of the project focuses on building the application's infrastructure.

Completed and ongoing work includes:

- Backend API development
- SQL database design and implementation
- Purdue Dining menu and nutrition database integration
- Nutrition calculation functionality
- Time-based dining court availability functions
- Frontend planning and UI mockups
- Overall application architecture and workflow design
- Machine learning-based food recognition

Automated portion estimation and continued improvement of ML recognition are planned for future development.

---

## Planned Features

### Mobile Application
- User authentication
- Meal image capture/upload
- Manual editing of detected foods
- Nutritional summary dashboard
- Meal history and progress tracking

### Backend
- REST API architecture
- Nutrition calculation engine
- Dining court menu retrieval
- User data management
- Database integration

### Database
- Purdue Dining nutritional information
- Menu schedules
- User profiles
- Saved meal history

### Machine Learning
- Multi-food object detection
- Automated food classification
- Portion estimation
- Context-aware recognition using dining court menus
- Improved calorie estimation

---

## Planned Workflow

1. User opens the application.
2. User captures or uploads a top-down image of their meal.
3. The application determines the user's dining location and retrieves the appropriate menu.
4. The image is processed by the food recognition model.
5. Detected food items are matched with menu entries.
6. Portion sizes are estimated.
7. Nutritional information is calculated using the database.
8. Results are displayed for user review.
9. The confirmed meal is stored in the user's history.

---

## Technology Stack

### Frontend
- React Native Mobile application

### Backend
- Node.js
- Express.js

### Database
- SQL

### APIs
- Purdue Dining menu and nutrition data

### Machine Learning
- YOLO object detection
- Image processing techniques
- Context-based food recognition

---

## Repository Structure

```
/
├── backend/          # Backend API and server
├── frontend/         # Mobile application
├── database/         # SQL schema and scripts
├── docs/             # Documentation
├── assets/           # Images and diagrams
├── research/         # Background papers and references
└── README.md
```

---

## Future Development

Future work will focus on:

- Improving portion estimation accuracy.
- Integrating the machine learning pipeline with the backend.
- Optimizing application performance for mobile deployment.
- Expanding nutritional analysis and visualization.
- Improving user experience through automated dietary recommendations.

---

## References

Research informing the future machine learning pipeline includes:

- Chrintz-Gath, G., Daivadanam, M., Matta, L., & McKeever, S. (2025). *Image-Based Dietary Assessment Using the Swedish Plate Model: Evaluation of Deep Learning–Based You Only Look Once (YOLO) Models.* JMIR Formative Research.

- Wang, Y., He, Y., Boushey, C. J., Zhu, F., & Delp, E. J. (2017). *Context Based Image Analysis with Application in Dietary Assessment and Evaluation.* Multimedia Tools and Applications.

- Fang, S., Shao, Z., Kerr, D. A., Boushey, C. J., & Zhu, F. (2019). *An End-to-End Image-Based Automatic Food Energy Estimation Technique Based on Learned Energy Distribution Images: Protocol and Methodology.* Nutrients.

---

## Authors

Developed as part of the Purdue University Vertically Integrated Projects (VIP) Program under the Imaging Processing and Analysis with Applications Team.

---

## License

This project is intended for educational and research purposes.
