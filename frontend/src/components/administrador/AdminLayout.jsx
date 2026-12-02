
import { Outlet } from 'react-router-dom';
import SidebarAdmin from './SidebarAdmin';

const AdminLayout = () => {
    return (
        <div className="admin-layout">
            <SidebarAdmin />
            <Outlet />
        </div>
    );
};

export default AdminLayout;
