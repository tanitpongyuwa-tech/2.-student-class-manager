# CORS is configured in config/application.rb for the local Vite development URL.
# Add your deployed frontend origin to the origins list before production deployment.
origins ENV.fetch("FRONTEND_ORIGIN", "http://localhost:5173")