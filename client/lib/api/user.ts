export interface User {
  _id: string;
  name: string;
  username: string;
  phoneNumber: string;
  university: string;
  profilePicture?: string;
  // Add other user properties as needed
}

export async function getUser(userId: string): Promise<User> {
  try {
    const response = await fetch(`http://localhost:3000/api/users/user?userId=${userId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch user: ${response.statusText}`);
    }

    const data = await response.json();
    return data.user;
  } catch (error) {
    console.error('Error fetching user:', error);
    throw error;
  }
}
