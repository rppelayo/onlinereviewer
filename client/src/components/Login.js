import React, { useState } from 'react';
import { useUser } from '../context/UserContext';
import { User, Users, AlertCircle } from 'lucide-react';

function Login() {
  const { users, createUser, loginUser, loading, error } = useUser();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newUser, setNewUser] = useState({ username: '', role: 'test_taker' });

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUser.username.trim()) return;

    try {
      await createUser(newUser.username.trim(), newUser.role);
      setNewUser({ username: '', role: 'test_taker' });
      setShowCreateForm(false);
      alert('User created successfully!');
    } catch (err) {
      // Error is handled by context
    }
  };

  const handleLogin = (user) => {
    loginUser(user);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-primary-100">
            <User className="h-6 w-6 text-primary-600" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Online Reviewer
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Choose your role to continue
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center space-x-2">
              <AlertCircle className="h-5 w-5 text-red-600" />
              <span className="text-red-800 font-medium">Error</span>
            </div>
            <p className="text-red-700 mt-1">{error}</p>
          </div>
        )}

        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Existing Users</h3>
            {users.length === 0 ? (
              <p className="text-gray-500 text-sm">No users found. Create a new user below.</p>
            ) : (
              <div className="space-y-2">
                {users.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-full ${
                        user.role === 'test_maker' ? 'bg-blue-100' : 'bg-green-100'
                      }`}>
                        {user.role === 'test_maker' ? (
                          <Users className="h-4 w-4 text-blue-600" />
                        ) : (
                          <User className="h-4 w-4 text-green-600" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{user.username}</p>
                        <p className="text-sm text-gray-500 capitalize">
                          {user.role.replace('_', ' ')}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleLogin(user)}
                      className="btn-primary text-sm"
                      disabled={loading}
                    >
                      Login
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">Create New User</h3>
              <button
                onClick={() => setShowCreateForm(!showCreateForm)}
                className="btn-secondary text-sm"
              >
                {showCreateForm ? 'Cancel' : 'New User'}
              </button>
            </div>

            {showCreateForm && (
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    value={newUser.username}
                    onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                    className="input-field"
                    placeholder="Enter username"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Role
                  </label>
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                    className="input-field"
                  >
                    <option value="test_taker">Test Taker - Can only take tests</option>
                    <option value="test_maker">Test Maker - Can create and manage tests</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="btn-primary w-full"
                  disabled={loading || !newUser.username.trim()}
                >
                  {loading ? 'Creating...' : 'Create User'}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 mb-2">Role Descriptions:</h4>
          <div className="space-y-2 text-sm text-blue-800">
            <div className="flex items-start space-x-2">
              <Users className="h-4 w-4 text-blue-600 mt-0.5" />
              <div>
                <strong>Test Maker:</strong> Can create tests, manage questions, set time limits, and generate tests from question banks.
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <User className="h-4 w-4 text-blue-600 mt-0.5" />
              <div>
                <strong>Test Taker:</strong> Can view available tests and take them. Cannot create or modify tests.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;