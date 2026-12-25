Rails.application.routes.draw do
  get "/up", to: proc { [200, {}, ["ok"]] }

  namespace :api do
    resources :students do
      post :check_in, on: :member
      get :attendances, on: :member

      resources :packages, only: %i[index create], controller: "student_packages"
      resources :receipts, only: %i[index], controller: "receipts"
    end

    post "/attendances/:id/undo", to: "attendances#undo"
  end
end