import { useState } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { Plus, Trash2 } from 'lucide-react';
import { db } from '../../../db/database';
import type { Tag } from '../../../db/database';
import { TAG_COLORS } from '../../../utils/constants';

interface TagManagerProps {
  tags: Tag[];
  onUpdate: () => void;
}

export function TagManager({ tags, onUpdate }: TagManagerProps) {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(TAG_COLORS[0]);

  const handleAdd = async () => {
    if (!newName.trim()) return;
    try {
      await db.tags.add({ name: newName.trim(), color: newColor });
      setNewName('');
      onUpdate();
    } catch {
      // Duplicate name
    }
  };

  const handleDelete = async (id: number) => {
    await db.tags.delete(id);
    onUpdate();
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {tags.map((tag) => (
          <div key={tag.id} className="flex items-center justify-between py-2">
            <Badge color={tag.color}>{tag.name}</Badge>
            <button
              onClick={() => handleDelete(tag.id!)}
              className="p-1 text-gray-400 dark:text-gray-500 hover:text-red-500"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="border-t dark:border-gray-700 pt-4">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Add New Tag</p>
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Input
              placeholder="Tag name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            />
          </div>
          <div className="flex gap-1">
            {TAG_COLORS.slice(0, 6).map((color) => (
              <button
                key={color}
                onClick={() => setNewColor(color)}
                className={`w-6 h-6 rounded-full transition-all ${
                  newColor === color ? 'ring-2 ring-offset-1 ring-gray-400' : ''
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          <Button size="sm" onClick={handleAdd}>
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
