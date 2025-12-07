export const userService = {
  async updateUser(id, data, api) {
    // PUT /api/users/{id}
    const resp = await api.put(`/api/users/${id}`, data);
    return resp.data;
  }
};





