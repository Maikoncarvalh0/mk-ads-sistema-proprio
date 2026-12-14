import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Clock, MapPin, Users } from 'lucide-react';
import { format } from 'date-fns';

const colorClasses = {
  blue: 'bg-blue-500/20 border-blue-500/30 hover:bg-blue-500/30',
  green: 'bg-green-500/20 border-green-500/30 hover:bg-green-500/30',
  red: 'bg-red-500/20 border-red-500/30 hover:bg-red-500/30',
  yellow: 'bg-yellow-500/20 border-yellow-500/30 hover:bg-yellow-500/30',
  purple: 'bg-purple-500/20 border-purple-500/30 hover:bg-purple-500/30',
  pink: 'bg-pink-500/20 border-pink-500/30 hover:bg-pink-500/30',
  orange: 'bg-orange-500/20 border-orange-500/30 hover:bg-orange-500/30'
};

export default function EventCard({ event, client, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`${colorClasses[event.color || 'blue']} border rounded-md p-2 cursor-pointer transition-all text-xs`}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-white truncate text-xs">{event.title}</p>
          {!event.all_day && (
            <div className="flex items-center gap-1 text-slate-300 mt-1">
              <Clock className="w-3 h-3" />
              <span className="text-[10px]">{format(new Date(event.start_date), 'HH:mm')}</span>
            </div>
          )}
          {client && (
            <p className="text-[10px] text-slate-400 truncate mt-1">{client.company || client.name}</p>
          )}
        </div>
      </div>
    </div>
  );
}