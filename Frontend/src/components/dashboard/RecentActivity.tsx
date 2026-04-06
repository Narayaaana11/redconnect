import { Droplets, UserPlus, Bell, CheckCircle, AlertTriangle } from 'lucide-react';

interface Activity {
  id: string;
  type: 'donation' | 'registration' | 'request' | 'fulfilled' | 'urgent';
  title: string;
  description: string;
  time: string;
}

interface RecentActivityProps {
  activities: Activity[];
}

export function RecentActivity({ activities }: RecentActivityProps) {
  const getIcon = (type: Activity['type']) => {
    switch (type) {
      case 'donation':
        return <Droplets className="w-4 h-4" />;
      case 'registration':
        return <UserPlus className="w-4 h-4" />;
      case 'request':
        return <Bell className="w-4 h-4" />;
      case 'fulfilled':
        return <CheckCircle className="w-4 h-4" />;
      case 'urgent':
        return <AlertTriangle className="w-4 h-4" />;
    }
  };

  const getIconColor = (type: Activity['type']) => {
    switch (type) {
      case 'donation':
        return 'bg-primary/10 text-primary';
      case 'registration':
        return 'bg-info/10 text-info';
      case 'request':
        return 'bg-warning/10 text-warning';
      case 'fulfilled':
        return 'bg-success/10 text-success';
      case 'urgent':
        return 'bg-critical/10 text-critical';
    }
  };

  return (
    <div className="card-dashboard">
      <h3 className="text-lg font-semibold text-foreground mb-4">Recent Activity</h3>
      <div className="space-y-4">
        {activities.map((activity) => (
          <div key={activity.id} className="flex items-start gap-3">
            <div className={`w-8 h-8 rounded-lg ${getIconColor(activity.type)} flex items-center justify-center flex-shrink-0`}>
              {getIcon(activity.type)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground">{activity.title}</p>
              <p className="text-sm text-muted-foreground truncate">{activity.description}</p>
            </div>
            <p className="text-xs text-muted-foreground whitespace-nowrap">{activity.time}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
