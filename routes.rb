Rails.application.routes.draw do
  namespace :api do
    resources :students do
      resources :attendances, only: [:index, :create, :destroy]
    end
  end
end
