import { proxy } from '@/app/calls-config';

export interface User {
  _id: string;
  name: string;
  username: string;
  phoneNumber: string;
  university: string;
  profilePicture?: string;
  // Add other user properties as needed
}

const API_BASE = proxy;
const USERS_ENDPOINT = `${API_BASE}/api/users`;

export async function getUser(userId: string): Promise<User> {
  try {
    const response = await fetch(`${USERS_ENDPOINT}/user?userId=${userId}`, {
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
