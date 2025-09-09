import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, Upload, FileText, Camera, Table, List, Code, Play } from 'lucide-react';

function Header() {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: BookOpen },
    { path: '/bulk-import', label: 'Bulk Import', icon: Upload },
    { path: '/csv-import', label: 'CSV Import', icon: FileText },
    { path: '/ocr-import', label: 'OCR Import', icon: Camera },
    { path: '/html-scraper', label: 'HTML Scraper', icon: Code },
    { path: '/spreadsheet', label: 'Spreadsheet', icon: Table },
    { path: '/questions', label: 'Questions', icon: List },
    { path: '/test', label: 'Take Test', icon: Play }
  ];

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-2">
            <BookOpen className="h-8 w-8 text-primary-600" />
            <h1 className="text-xl font-bold text-gray-900">Online Reviewer</h1>
          </div>
          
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
        </div>
      </div>
    </header>
  );
}

export default Header;