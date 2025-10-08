import { NextResponse } from 'next/server';

// Dummy user for demonstration
const USER = {
  username: 'admin',
  password: 'password123',
};

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    if (username === USER.username && password === USER.password) {
      // Set login flag in response (client should set in localStorage)
      return NextResponse.json({ success: true, message: 'Login successful' });
    } else {
      return NextResponse.json({ success: false, message: 'Invalid credentials' }, { status: 401 });
    }
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Invalid request' }, { status: 400 });
  }
}
