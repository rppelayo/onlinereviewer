import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { BookOpen, Upload, FileText, Camera, Table, List, Code, LogOut, User } from 'lucide-react';

function Header() {
  const location = useLocation();
  const { currentUser, logoutUser, isTestMaker } = useUser();

  const testMakerNavItems = [
    { path: '/', label: 'Dashboard', icon: BookOpen },
    { path: '/bulk-import', label: 'Bulk Import', icon: Upload },
    { path: '/csv-import', label: 'CSV Import', icon: FileText },
    { path: '/ocr-import', label: 'OCR Import', icon: Camera },
    { path: '/html-scraper', label: 'HTML Scraper', icon: Code },
    { path: '/spreadsheet', label: 'Spreadsheet', icon: Table },
    { path: '/questions', label: 'Questions', icon: List }
  ];

  const testTakerNavItems = [
    { path: '/', label: 'Available Tests', icon: BookOpen }
  ];

  const navItems = isTestMaker ? testMakerNavItems : testTakerNavItems;

  const handleLogout = () => {
    logoutUser();
  };

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-2">
            <BookOpen className="h-8 w-8 text-primary-600" />
            <h1 className="text-xl font-bold text-gray-900">Online Reviewer</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <nav className="flex space-x-1">
              {navItems.map(({ path, label, icon: Icon }) => (
                <Link
                  key={path}
                  to={path}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                    location.pathname === path
                      ? 'bg-primary-100 text-primary-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </Link>
              ))}
            </nav>

            {currentUser && (
              <div className="flex items-center space-x-3 border-l pl-4">
                <div className="flex items-center space-x-2">
                  <div className={`p-1.5 rounded-full ${
                    isTestMaker ? 'bg-blue-100' : 'bg-green-100'
                  }`}>
                    <User className={`h-4 w-4 ${
                      isTestMaker ? 'text-blue-600' : 'text-green-600'
                    }`} />
                  </div>
                  <div className="text-sm">
                    <p className="font-medium text-gray-900">{currentUser.username}</p>
                    <p className="text-gray-500 capitalize">
                      {currentUser.role.replace('_', ' ')}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors duration-200"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;