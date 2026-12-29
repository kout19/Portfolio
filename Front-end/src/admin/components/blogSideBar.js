import React,{useState} from "react";
import { useNavigate } from "react-router-dom";
import { FaBlog, FaBell, FaUser, FaSignInAlt, FaBars, FaTimes } from 'react-icons/fa';
import { logoutAdmin } from "../../services/api";

const SideBar = ({ setSelectedComponenet }) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isBlogOpen, setIsBlogOpen] = useState(false);
  const handleLogout = async () => {
    try {
      await logoutAdmin();
    } catch (error) {
      console.error("Logout request failed:", error.message);
    } finally {
      navigate("/admin/login", { replace: true });
    }
  };
  const handleBlog = () => {
    setIsBlogOpen(!isBlogOpen);
  }
  const selectSection = (section) => {
    setSelectedComponenet(section);
    setIsOpen(false);
  };
  return (
    <>
      <button
        className="md:hidden p-2 bg-gray-800 text-white fixed top-10 left-0 z-50"
        onClick={()=>setIsOpen(!isOpen)}
      >
        {isOpen ? <FaTimes/> : <FaBars/>}
      </button>
      <div className={`z-40 h-screen w-64 absolute text-sm md:w-64 bg-gray-800 text-white left-0 transform ${
        isOpen ? "translate-x-0" : "-translate-x-full" } transition-transform md:relative md:translate-x-0`}>
      {/* <div className="p-4 text-xl font-bold border-b border-gray-700">
         Admin panel 
      </div> */}
      <nav className="flex-1 p-4">
          <ul className="space-y-4">
            <li className="flex items-center gap-2 hover:bg-gray-700 px-3 py-2 rounded">
              <button
                onClick={() => selectSection("overview")}
                className="block px-4 py-2 rounded hover:bg-gray-700"
              >
                Dashboard
              </button>
            </li>
            <li className="flex items-center gap-2 hover:bg-gray-700 px-3 py-2 rounded">
              <button
                onClick={() => selectSection("resume")}
                className="block px-4 py-2 rounded hover:bg-gray-700"
              >
                Resume Management
              </button>
            </li>
            <li className="flex items-center gap-2 hover:bg-gray-700 px-3 py-2 rounded">
              <button
                onClick={() => selectSection("messages")}
                className="block px-4 py-2 rounded hover:bg-gray-700"
              >
                Messages
              </button>
            </li>
            <li className="flex items-center gap-2 hover:bg-gray-700 px-3 py-2 rounded">
              <button 
                onClick={handleBlog}
                className=" flex items-center gap-2 text-left px-1 py-1 rounded hover:bg-gray-700">
                <FaBlog/> <span>Manage Blogs</span>
              </button>
              </li>
            {isBlogOpen && (
                <ul className="pl-6 space-2 mt-2">
                  <li>
                  <button onClick={() => selectSection("fetchBlogs")}
                    className="block px-4 py-2 rounded hover:bg-gray-700">
                      View Blogs
                    </button>
                  </li>
                  <li>
                  <button onClick={() => selectSection("postBlog")}
                    className="block px-4 py-2 rounded hover:bg-gray-700">
                      Post Blog
                    </button>
                  </li>
                </ul>
              )}
            
          <li className="flex items-center gap-2 hover:bg-gray-700 px-3 py-2 rounded">
            <FaBell />
            <button
              type="button"
              onClick={() => selectSection("notifications")}
              className="px-1 py-2 text-left"
            >
              Notifications
            </button>
          </li>
          <li className="flex items-center gap-2 hover:bg-gray-700 px-3 py-2 rounded">
            <FaUser/> <span>Profile</span>
          </li>
        </ul>
      </nav>
      <div className="p-4 border-t border-gray-700 ">
        <button onClick={handleLogout} className="flex items-center gap-2 w-full  hover:text-red-400">
         <FaSignInAlt/><span>Logout</span>
        </button>
      </div>
    </div>
    </>
    
  );
}
export default SideBar;