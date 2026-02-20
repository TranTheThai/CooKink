import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { DndContext, closestCenter } from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { mockCreateRecipe } from '../MOCK_DATA/recipes';

type SortableItem = { id: string; text: string };

const SortableIngredientRow: React.FC<{
  item: SortableItem;
  onChange: (id: string, value: string) => void;
}> = ({ item, onChange }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className={`sortable-item ${isDragging ? 'dragging' : ''}`}>
      <button className="drag-handle" type="button" {...attributes} {...listeners}>
        ⋮⋮
      </button>
      <input
        className="input"
        value={item.text}
        onChange={(event) => onChange(item.id, event.target.value)}
      />
      <span className="more">⋯</span>
    </div>
  );
};

const SortableStepRow: React.FC<{
  item: SortableItem;
  index: number;
  onChange: (id: string, value: string) => void;
}> = ({ item, index, onChange }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className={`step-row ${isDragging ? 'dragging' : ''}`}>
      <div className="step-index">{index + 1}</div>
      <button className="drag-handle" type="button" {...attributes} {...listeners}>
        ⋮⋮
      </button>
      <textarea
        className="input"
        value={item.text}
        onChange={(event) => onChange(item.id, event.target.value)}
      />
      <span className="more">⋯</span>
    </div>
  );
};

export default function CreateRecipePage() {
  // MOCK DATA: Khi nối backend, thay mockCreateRecipe bằng data GET /api/recipes/:id
  const [ingredients, setIngredients] = useState<SortableItem[]>(mockCreateRecipe.ingredients);
  const [steps, setSteps] = useState<SortableItem[]>(mockCreateRecipe.steps);

  const handleIngredientDrag = (event: any) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setIngredients((items) => {
      const oldIndex = items.findIndex((item) => item.id === active.id);
      const newIndex = items.findIndex((item) => item.id === over.id);
      return arrayMove(items, oldIndex, newIndex);
    });
  };

  const handleStepDrag = (event: any) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setSteps((items) => {
      const oldIndex = items.findIndex((item) => item.id === active.id);
      const newIndex = items.findIndex((item) => item.id === over.id);
      return arrayMove(items, oldIndex, newIndex);
    });
  };

  const updateIngredient = (id: string, value: string) => {
    setIngredients((items) =>
      items.map((item) => (item.id === id ? { ...item, text: value } : item)),
    );
  };

  const updateStep = (id: string, value: string) => {
    setSteps((items) => items.map((item) => (item.id === id ? { ...item, text: value } : item)));
  };

  return (
    <div className="recipe-create page-wide">
      <div className="create-header">
        <div>
          <div className="muted">Tạo công thức mới</div>
          <div className="create-tabs">
            <span className="create-tab active">Công thức</span>
            <Link to="/create-post" className="create-tab">
              Bài đăng
            </Link>
          </div>
        </div>
        <div className="action-row">
          <button className="btn btn-outline">Xóa</button>
          <button className="btn btn-outline">Lưu &amp; Đóng</button>
          <button className="btn">Lên sóng</button>
        </div>
      </div>

      <div className="create-top">
        <div className="upload-card">
          <div className="upload-icon">📷</div>
          <div className="muted">Bạn đã đăng hình món mình nấu ở đây chưa?</div>
          <div className="muted">Chia sẻ với mọi người thành phẩm nấu nướng của bạn!</div>
        </div>
        <div className="panel">
          <input className="input" placeholder="Tên món: Món canh bí ngon nhất nhà mình" />
          <div className="author-inline">
            <div className="avatar" />
            <div>
              <div className="author-name">Trần Thế Thái</div>
              <div className="muted">@cook_115353451</div>
            </div>
          </div>
          <textarea
            className="input"
            placeholder="Hãy chia sẻ với mọi người về món này của bạn nhé..."
          />
        </div>
      </div>

      <div className="create-body">
        <div className="panel">
          <div className="section-header">
            <h2>Nguyên liệu</h2>
            <div className="inline-fields">
              <div>
                <div className="muted">Khẩu phần</div>
                <input className="input small" placeholder="2 người" />
              </div>
            </div>
          </div>

          <DndContext collisionDetection={closestCenter} onDragEnd={handleIngredientDrag}>
            <SortableContext
              items={ingredients.map((item) => item.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="sortable-list">
                {ingredients.map((item) => (
                  <SortableIngredientRow key={item.id} item={item} onChange={updateIngredient} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
          <div className="action-row">
            <button className="btn btn-outline">+ Phần</button>
            <button className="btn btn-outline">+ Nguyên liệu</button>
          </div>
        </div>

        <div className="panel">
          <div className="section-header">
            <h2>Các bước</h2>
            <div className="inline-fields">
              <div>
                <div className="muted">Thời gian nấu</div>
                <input className="input small" placeholder="1 tiếng 30 phút" />
              </div>
            </div>
          </div>

          <DndContext collisionDetection={closestCenter} onDragEnd={handleStepDrag}>
            <SortableContext
              items={steps.map((item) => item.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="sortable-list">
                {steps.map((item, index) => (
                  <SortableStepRow key={item.id} item={item} index={index} onChange={updateStep} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
          <button className="btn btn-outline">+ Thêm bước</button>
        </div>
      </div>
    </div>
  );
}
