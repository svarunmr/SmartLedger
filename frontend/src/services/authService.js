import apiClient from "./apiClient";

export const loginUser = async (
  username,
  password
) => {

  const response =
    await apiClient.post(
      "/auth/jwt/create/",
      {
        username,
        password,
      }
    );

  // STORE TOKENS

  localStorage.setItem(
    "access_token",
    response.data.access
  );

  localStorage.setItem(
    "refresh_token",
    response.data.refresh
  );

  return response.data;
};

export const registerUser = async (
  userData
) => {

  const response =
    await apiClient.post(
      "/auth/users/",
      userData
    );

  return response.data;
};

export const getCurrentUser =
  async () => {

    const response =
      await apiClient.get(
        "/auth/users/me/"
      );

    return response.data;
  };

export const logoutUser = () => {

  localStorage.removeItem(
    "access_token"
  );

  localStorage.removeItem(
    "refresh_token"
  );
};

export const login = loginUser;
export const register = registerUser;
export const logout = logoutUser;
