import React, { useEffect, useState, useRef } from 'react';
import { BrandLogo, useBrand } from '../brand';
import { ref, onValue, push, update } from 'firebase/database';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { database, storage } from '../firebase';
import { UserData, SupportMessage } from '../types';

interface SupportChatModalProps {
  user: UserData | null;
  isOpen: boolean;
  onClose: () => void;
}

export const SupportChatModal: React.FC<SupportChatModalProps> = ({ user, isOpen, onClose }) => {
  const { brand } = useBrand();
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [textInput, setTextInput] = useState('');
  const chatBodyRef = useRef<HTMLDivElement>(null);

  // Floating button dragging state
  const floatBtnRef = useRef<HTMLDivElement>(null);
  const [btnPos, setBtnPos] = useState({ left: undefined as number | undefined, top: undefined as number | undefined });
  const isDraggingRef = useRef(false);
  const isMovedRef = useRef(false);
  const startPosRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!user || !isOpen) return;

    const chatRef = ref(database, `support_chats/${user.phone}/messages`);
    const unsubscribe = onValue(chatRef, (snap) => {
      if (snap.exists()) {
        const msgs = Object.values(snap.val()) as SupportMessage[];
        msgs.sort((a, b) => a.timestamp - b.timestamp);
        setMessages(msgs);
        setTimeout(() => {
          if (chatBodyRef.current) {
            chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
          }
        }, 100);
      } else {
        setMessages([]);
      }
    });

    return () => unsubscribe();
  }, [user, isOpen]);

  const pushCsMessage = async (type: 'text' | 'image', content: string) => {
    if (!user) return;
    const msg: SupportMessage = {
      sender: 'user',
      type,
      content,
      timestamp: Date.now(),
    };

    await push(ref(database, `support_chats/${user.phone}/messages`), msg);
    await update(ref(database, `support_chats/${user.phone}/userInfo`), {
      uid: user.uid,
      phone: user.phone,
      name: user.name || user.phone,
      lastMessageTime: Date.now(),
      unreadByAdmin: true,
    });
  };

  const sendText = () => {
    if (!textInput.trim()) return;
    const txt = textInput.trim();
    setTextInput('');
    pushCsMessage('text', txt);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user || !e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    if (file.size > 5 * 1024 * 1024) {
      alert('Image too large! Maximum size 5MB.');
      return;
    }

    try {
      pushCsMessage('text', '[Uploading image...]');
      const ext = file.name.split('.').pop();
      const fileName = `cs_${user.phone}_${Date.now()}.${ext}`;
      const fileRef = storageRef(storage, `support_images/${fileName}`);
      await uploadBytes(fileRef, file);
      const downloadUrl = await getDownloadURL(fileRef);
      pushCsMessage('image', downloadUrl);
    } catch (err) {
      console.error(err);
      alert('Image upload failed');
    }
  };

  // Drag handlers for floating button
  const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    isDraggingRef.current = true;
    isMovedRef.current = false;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    if (floatBtnRef.current) {
      const rect = floatBtnRef.current.getBoundingClientRect();
      startPosRef.current = { x: clientX - rect.left, y: clientY - rect.top };
    }
  };

  const handleTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const newX = clientX - startPosRef.current.x;
    const newY = clientY - startPosRef.current.y;
    setBtnPos({ left: newX, top: newY });
    isMovedRef.current = true;
  };

  const handleTouchEnd = () => {
    isDraggingRef.current = false;
  };

  return (
    <>
      {/* Floating Button */}
      <div
        ref={floatBtnRef}
        style={{
          left: btnPos.left !== undefined ? `${btnPos.left}px` : undefined,
          top: btnPos.top !== undefined ? `${btnPos.top}px` : undefined,
          bottom: btnPos.top === undefined ? '100px' : undefined,
          right: btnPos.left === undefined ? '20px' : undefined,
        }}
        onMouseDown={handleTouchStart}
        onMouseMove={handleTouchMove}
        onMouseUp={handleTouchEnd}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={() => {
          if (isMovedRef.current) return;
          if (!user) {
            alert('Please login first to chat with support!');
            return;
          }
          onClose(); // Toggle / Open
        }}
        id="csFloatBtn"
        className="fixed z-[9999] w-[52px] h-[52px] rounded-full bg-gradient-to-tr from-amber-600 via-amber-400 to-yellow-300 border-2 border-[#1c1c24] shadow-[0_4px_25px_rgba(245,158,11,0.6)] flex items-center justify-center cursor-grab active:cursor-grabbing select-none hover:scale-110 transition-transform"
      >
        <i className="fas fa-headset text-2xl text-gray-950"></i>
      </div>

      {/* Support Chat Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-[6000] bg-[#141418] flex flex-col h-[100dvh] w-full max-w-[480px] mx-auto shadow-2xl text-gray-100">
          <div className="bg-gradient-to-r from-[#22222a] via-[#1f1f28] to-[#18181c] p-4 border-b border-white/10 flex justify-between items-center text-white shadow-md">
            <i
              className="fas fa-angle-left text-2xl cursor-pointer text-amber-400 hover:scale-110 transition"
              onClick={onClose}
            ></i>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl overflow-hidden bg-[#22222e] border border-amber-400/40 flex items-center justify-center p-0.5 shadow-inner">
                <BrandLogo className="w-full h-full object-contain" />
              </div>
              <h2 className="font-black text-base tracking-widest uppercase text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-amber-400 to-amber-500 drop-shadow-sm">
                {brand.name} Support
              </h2>
            </div>
            <div className="w-6"></div>
          </div>

          <div
            ref={chatBodyRef}
            className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#141418] flex flex-col relative"
          >
            {messages.length === 0 ? (
              <div className="text-center text-gray-500 font-bold text-xs mt-12 uppercase tracking-widest space-y-3">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-[#1c1c26] border border-amber-400/30 p-2.5 flex items-center justify-center shadow-lg">
                  <BrandLogo className="w-full h-full object-contain drop-shadow-md" />
                </div>
                <p className="text-gray-200 font-black text-sm">How can we help you?</p>
                <p className="text-[10px] text-gray-500">Customer Service 24/7</p>
              </div>
            ) : (
              messages.map((m, idx) => {
                const isMe = m.sender === 'user';
                const time = new Date(m.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <div
                    key={idx}
                    className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[78%] p-3.5 shadow-lg ${
                        isMe
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-gray-950 font-bold rounded-2xl rounded-tr-xs border border-amber-300/40'
                          : 'bg-[#22222a] border border-white/10 text-gray-100 rounded-2xl rounded-tl-xs'
                      }`}
                    >
                      {m.type === 'image' ? (
                        <img
                          src={m.content}
                          alt="Support attachment"
                          className="max-w-[200px] rounded-lg cursor-pointer border border-white/10 shadow-sm"
                          onClick={() => window.open(m.content, '_blank')}
                        />
                      ) : (
                        <p className="text-[13px] leading-relaxed whitespace-pre-wrap">{m.content}</p>
                      )}
                      <span
                        className={`text-[9px] font-black block mt-1.5 ${
                          isMe ? 'text-gray-900/70 text-right' : 'text-gray-400 text-left'
                        }`}
                      >
                        {time}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="bg-[#1c1c24] border-t border-white/10 p-3 flex items-center gap-2 pb-6 shadow-[0_-5px_20px_rgba(0,0,0,0.5)]">
            <label className="text-amber-400 text-2xl cursor-pointer p-2 hover:scale-110 active:scale-90 transition">
              <i className="fas fa-image"></i>
              <input
                type="file"
                className="hidden"
                accept="image/*"
                onChange={handleImageUpload}
              />
            </label>
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') sendText();
              }}
              className="flex-1 bg-[#282834] border border-white/10 text-white rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-amber-400 transition placeholder-gray-500"
              placeholder="Type your message..."
            />
            <button
              onClick={sendText}
              className="w-12 h-12 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-gray-950 flex items-center justify-center text-lg shadow-lg active:scale-90 transition cursor-pointer"
            >
              <i className="fas fa-paper-plane"></i>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
